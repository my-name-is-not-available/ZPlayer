import utils from './utils';
import Icons from './icons';

/**
 * Controller 类 - 播放器控制器模块
 *
 * 负责处理所有用户交互事件，包括：
 * - 播放/暂停控制
 * - 进度条拖拽
 * - 音量控制
 * - 播放模式切换
 * - 播放列表显示/隐藏
 * - 迷你模式切换
 * - 切歌控制
 * - 歌词显示控制
 */
class Controller {
    /**
     * 构造函数
     * @param {ZPlayer} player - 播放器实例
     */
    constructor(player) {
        this.player = player;

        // 初始化各个控制器
        this.initPlayButton();       // 播放按钮
        this.initPlayBar();          // 进度条
        this.initOrderButton();      // 播放顺序按钮
        this.initLoopButton();       // 循环模式按钮
        this.initMenuButton();       // 菜单按钮
        if (!utils.isMobile) {
            this.initVolumeButton(); // 音量控制（非移动端）
        }
        this.initMiniSwitcher();     // 迷你模式切换
        this.initSkipButton();       // 切歌按钮
        this.initLrcButton();        // 歌词显示按钮
    }

    /**
     * 初始化播放按钮点击事件
     * 点击封面图时切换播放/暂停
     */
    initPlayButton() {
        this.player.template.pic.addEventListener('click', () => {
            this.player.toggle();
        });
    }

    /**
     * 初始化播放进度条拖拽功能
     * 支持鼠标拖拽和触摸拖拽
     */
    initPlayBar() {
        /**
         * 拖拽过程中的处理函数
         * 更新进度条位置、歌词位置和时间显示
         */
        const thumbMove = (e) => {
            // 计算拖拽位置的百分比（支持鼠标和触摸）
            let percentage = ((e.clientX || e.changedTouches[0].clientX) - this.player.template.barWrap.getBoundingClientRect().left) / this.player.template.barWrap.clientWidth;
            // 限制在 0-1 之间
            percentage = Math.max(percentage, 0);
            percentage = Math.min(percentage, 1);

            // 更新进度条显示
            this.player.bar.set('played', percentage, 'width');
            // 更新歌词位置
            this.player.lrc && this.player.lrc.update(percentage * this.player.duration);
            // 更新当前时间显示
            this.player.template.ptime.innerHTML = utils.secondToTime(percentage * this.player.duration);
        };

        /**
         * 拖拽结束时的处理函数
         * 跳转到拖拽位置并恢复时间更新
         */
        const thumbUp = (e) => {
            // 移除拖拽事件监听
            document.removeEventListener(utils.nameMap.dragEnd, thumbUp);
            document.removeEventListener(utils.nameMap.dragMove, thumbMove);

            // 计算最终位置的百分比
            let percentage = ((e.clientX || e.changedTouches[0].clientX) - this.player.template.barWrap.getBoundingClientRect().left) / this.player.template.barWrap.clientWidth;
            percentage = Math.max(percentage, 0);
            percentage = Math.min(percentage, 1);

            // 更新进度条和跳转播放位置
            this.player.bar.set('played', percentage, 'width');
            this.player.seek(percentage * this.player.duration);

            // 恢复时间更新
            this.player.disableTimeupdate = false;
        };

        // 监听拖拽开始事件（支持鼠标和触摸）
        this.player.template.barWrap.addEventListener(utils.nameMap.dragStart, () => {
            this.player.disableTimeupdate = true;  // 禁用时间更新
            document.addEventListener(utils.nameMap.dragMove, thumbMove);
            document.addEventListener(utils.nameMap.dragEnd, thumbUp);
        });
    }

    /**
     * 初始化音量控制功能
     * 支持点击静音和拖拽调节音量
     */
    initVolumeButton() {
        /**
         * 点击音量按钮切换静音/恢复
         */
        this.player.template.volumeButton.addEventListener('click', () => {
            if (this.player.audio.muted) {
                // 当前是静音状态，恢复音量
                this.player.volume(this.player.audio.volume, true);
            } else {
                // 静音
                this.player.audio.muted = true;
                this.player.switchVolumeIcon();
                this.player.bar.set('volume', 0, 'height');
            }
        });

        /**
         * 拖拽音量条过程中的处理函数
         */
        const thumbMove = (e) => {
            // 计算音量百分比（垂直方向，从下到上）
            let percentage = 1 - ((e.clientY || e.changedTouches[0].clientY) - this.player.template.volumeBar.getBoundingClientRect().top) / this.player.template.volumeBar.clientHeight;
            percentage = Math.max(percentage, 0);
            percentage = Math.min(percentage, 1);
            this.player.volume(percentage);
        };

        /**
         * 拖拽音量条结束时的处理函数
         */
        const thumbUp = (e) => {
            // 移除激活状态
            this.player.template.volumeBarWrap.classList.remove('zplayer-volume-bar-wrap-active');
            document.removeEventListener(utils.nameMap.dragEnd, thumbUp);
            document.removeEventListener(utils.nameMap.dragMove, thumbMove);

            // 计算最终音量百分比
            let percentage = 1 - ((e.clientY || e.changedTouches[0].clientY) - this.player.template.volumeBar.getBoundingClientRect().top) / this.player.template.volumeBar.clientHeight;
            percentage = Math.max(percentage, 0);
            percentage = Math.min(percentage, 1);
            this.player.volume(percentage);
        };

        // 监听音量条拖拽开始事件
        this.player.template.volumeBarWrap.addEventListener(utils.nameMap.dragStart, () => {
            this.player.template.volumeBarWrap.classList.add('zplayer-volume-bar-wrap-active');
            document.addEventListener(utils.nameMap.dragMove, thumbMove);
            document.addEventListener(utils.nameMap.dragEnd, thumbUp);
        });
    }

    /**
     * 初始化播放顺序切换按钮
     * 支持：列表循环 <-> 随机播放
     */
    initOrderButton() {
        this.player.template.order.addEventListener('click', () => {
            if (this.player.options.order === 'list') {
                // 切换到随机模式
                this.player.options.order = 'random';
                this.player.template.order.innerHTML = Icons.orderRandom;
            } else if (this.player.options.order === 'random') {
                // 切换到列表模式
                this.player.options.order = 'list';
                this.player.template.order.innerHTML = Icons.orderList;
            }
        });
    }

    /**
     * 初始化循环模式切换按钮
     * 支持：不循环 <-> 全部循环 <-> 单曲循环
     * 注意：单首歌曲时不支持单曲循环模式
     */
    initLoopButton() {
        this.player.template.loop.addEventListener('click', () => {
            if (this.player.list.audios.length > 1) {
                // 多首歌曲：不循环 -> 全部循环 -> 单曲循环
                if (this.player.options.loop === 'one') {
                    this.player.options.loop = 'none';
                    this.player.template.loop.innerHTML = Icons.loopNone;
                } else if (this.player.options.loop === 'none') {
                    this.player.options.loop = 'all';
                    this.player.template.loop.innerHTML = Icons.loopAll;
                } else if (this.player.options.loop === 'all') {
                    this.player.options.loop = 'one';
                    this.player.template.loop.innerHTML = Icons.loopOne;
                }
            } else {
                // 单首歌曲：不循环 <-> 全部循环（等同单曲循环）
                if (this.player.options.loop === 'one' || this.player.options.loop === 'all') {
                    this.player.options.loop = 'none';
                    this.player.template.loop.innerHTML = Icons.loopNone;
                } else if (this.player.options.loop === 'none') {
                    this.player.options.loop = 'all';
                    this.player.template.loop.innerHTML = Icons.loopAll;
                }
            }
        });
    }

    /**
     * 初始化菜单按钮
     * 点击切换播放列表的显示/隐藏
     */
    initMenuButton() {
        this.player.template.menu.addEventListener('click', () => {
            this.player.list.toggle();
        });
    }

    /**
     * 初始化迷你模式切换按钮
     * 点击切换迷你模式和正常模式
     */
    initMiniSwitcher() {
        this.player.template.miniSwitcher.addEventListener('click', () => {
            this.player.setMode(this.player.mode === 'mini' ? 'normal' : 'mini');
        });
    }

    /**
     * 初始化切歌按钮
     * 包括：上一首、下一首、播放/暂停
     */
    initSkipButton() {
        // 上一首按钮
        this.player.template.skipBackButton.addEventListener('click', () => {
            this.player.skipBack();
        });
        // 下一首按钮
        this.player.template.skipForwardButton.addEventListener('click', () => {
            this.player.skipForward();
        });
        // 播放/暂停按钮
        this.player.template.skipPlayButton.addEventListener('click', () => {
            this.player.toggle();
        });
    }

    /**
     * 初始化歌词显示按钮
     * 点击切换歌词的显示/隐藏
     */
    initLrcButton() {
        this.player.template.lrcButton.addEventListener('click', () => {
            if (this.player.template.lrcButton.classList.contains('zplayer-icon-lrc-inactivity')) {
                // 当前是隐藏状态，显示歌词
                this.player.template.lrcButton.classList.remove('zplayer-icon-lrc-inactivity');
                this.player.lrc && this.player.lrc.show();
            } else {
                // 当前是显示状态，隐藏歌词
                this.player.template.lrcButton.classList.add('zplayer-icon-lrc-inactivity');
                this.player.lrc && this.player.lrc.hide();
            }
        });
    }
}

export default Controller;
