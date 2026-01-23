import tplListItem from '../template/list-item.art';
import utils from './utils';
import smoothScroll from 'smoothscroll';

/**
 * List 类 - 播放列表管理模块
 *
 * 负责管理播放列表的所有操作，包括：
 * - 歌曲切换
 * - 添加/删除歌曲
 * - 播放列表显示/隐藏
 * - 播放列表项点击事件处理
 */
class List {
    /**
     * 构造函数
     * @param {ZPlayer} player - 播放器实例
     */
    constructor(player) {
        this.player = player;
        this.index = 0;                     // 当前播放歌曲索引
        this.audios = this.player.options.audio;  // 歌曲数组
        this.showing = true;                // 播放列表是否显示

        // 设置播放列表高度（不超过最大高度）
        this.player.template.list.style.height = `${Math.min(this.player.template.list.scrollHeight, this.player.options.listMaxHeight)}px`;

        // 绑定事件监听器
        this.bindEvents();
    }

    /**
     * 绑定播放列表点击事件
     * 处理歌曲点击，支持点击当前歌曲切换播放/暂停
     */
    bindEvents() {
        this.player.template.list.addEventListener('click', (e) => {
            // 获取点击的目标元素（可能是 li 或其子元素）
            let target;
            if (e.target.tagName.toUpperCase() === 'LI') {
                target = e.target;
            } else {
                target = e.target.parentElement;
            }

            // 从索引号获取歌曲索引（索引号从 1 开始，数组从 0 开始）
            const audioIndex = parseInt(target.getElementsByClassName('zplayer-list-index')[0].innerHTML) - 1;

            if (audioIndex !== this.index) {
                // 点击非当前歌曲：切换并播放
                this.switch(audioIndex);
                this.player.play();
            } else {
                // 点击当前歌曲：切换播放/暂停
                this.player.toggle();
            }
        });
    }

    /**
     * 显示播放列表
     */
    show() {
        this.showing = true;

        // 滚动到当前歌曲位置（每行高度 33px）
        this.player.template.list.scrollTop = this.index * 33;

        // 设置列表高度
        this.player.template.list.style.height = `${Math.min(this.player.template.list.scrollHeight, this.player.options.listMaxHeight)}px`;

        // 触发列表显示事件
        this.player.events.trigger('listshow');
    }

    /**
     * 隐藏播放列表
     */
    hide() {
        this.showing = false;

        // 先设置高度到正确值（用于动画）
        this.player.template.list.style.height = `${Math.min(this.player.template.list.scrollHeight, this.player.options.listMaxHeight)}px`;

        // 延迟设置为 0，触发高度过渡动画
        setTimeout(() => {
            this.player.template.list.style.height = '0px';
            this.player.events.trigger('listhide');
        }, 0);
    }

    /**
     * 切换播放列表的显示/隐藏状态
     */
    toggle() {
        if (this.showing) {
            this.hide();
        } else {
            this.show();
        }
    }

    /**
     * 添加歌曲到播放列表
     * @param {Object|Array} audios - 歌曲对象或歌曲数组
     */
    add(audios) {
        // 触发添加事件
        this.player.events.trigger('listadd', {
            audios: audios,
        });

        // 如果传入的是单个歌曲对象，转换为数组
        if (Object.prototype.toString.call(audios) !== '[object Array]') {
            audios = [audios];
        }

        // 规范化歌曲对象属性
        audios.map((item) => {
            item.name = item.name || item.title || 'Audio name';      // 歌曲名
            item.artist = item.artist || item.author || 'Audio artist'; // 歌手
            item.cover = item.cover || item.pic;                         // 封面图
            item.type = item.type || 'normal';                           // 音频类型
            return item;
        });

        // 记录添加前的状态
        const wasSingle = !(this.audios.length > 1);  // 是否只有一首歌
        const wasEmpty = this.audios.length === 0;     // 是否为空

        // 渲染并添加列表项到 DOM
        this.player.template.list.innerHTML += tplListItem({
            theme: this.player.options.theme,
            audio: audios,
            index: this.audios.length + 1,  // 新歌曲的起始索引号
        });

        // 将新歌曲添加到数组
        this.audios = this.audios.concat(audios);

        // 如果之前只有一首歌，现在有多首了，添加播放列表样式
        if (wasSingle && this.audios.length > 1) {
            this.player.container.classList.add('zplayer-withlist');
        }

        // 重新生成随机播放顺序
        this.player.randomOrder = utils.randomOrder(this.audios.length);

        // 更新列表指示器元素引用
        this.player.template.listCurs = this.player.container.querySelectorAll('.zplayer-list-cur');

        // 设置新歌曲的指示器颜色
        this.player.template.listCurs[this.audios.length - 1].style.backgroundColor = audios.theme || this.player.options.theme;

        // 如果之前是空列表，自动切换到第一首歌
        if (wasEmpty) {
            if (this.player.options.order === 'random') {
                this.switch(this.player.randomOrder[0]);
            } else {
                this.switch(0);
            }
        }
    }

    /**
     * 从播放列表中移除歌曲
     * @param {Number} index - 要移除的歌曲索引
     */
    remove(index) {
        // 触发移除事件
        this.player.events.trigger('listremove', {
            index: index,
        });

        if (this.audios[index]) {
            if (this.audios.length > 1) {
                // 获取所有列表项 DOM
                const list = this.player.container.querySelectorAll('.zplayer-list li');

                // 移除对应 DOM 元素
                list[index].remove();

                // 从数组中移除
                this.audios.splice(index, 1);

                // 移除对应的歌词
                this.player.lrc && this.player.lrc.remove(index);

                // 如果移除的是当前播放的歌曲
                if (index === this.index) {
                    if (this.audios[index]) {
                        // 还有下一首，切换到当前索引（原位置）
                        this.switch(index);
                    } else {
                        // 没有下一首，切换到上一首
                        this.switch(index - 1);
                    }
                }

                // 如果当前播放索引大于移除的索引，索引减 1
                if (this.index > index) {
                    this.index--;
                }

                // 更新后续歌曲的索引号显示
                for (let i = index; i < list.length; i++) {
                    list[i].getElementsByClassName('zplayer-list-index')[0].textContent = i;
                }

                // 如果只剩一首歌，移除播放列表样式
                if (this.audios.length === 1) {
                    this.player.container.classList.remove('zplayer-withlist');
                }

                // 更新列表指示器元素引用
                this.player.template.listCurs = this.player.container.querySelectorAll('.zplayer-list-cur');
            } else {
                // 只剩一首歌时，清空播放列表
                this.clear();
            }
        }
    }

    /**
     * 切换到指定索引的歌曲
     * @param {Number} index - 歌曲索引
     */
    switch(index) {
        // 触发切换事件
        this.player.events.trigger('listswitch', {
            index: index,
        });

        // 检查索引是否有效
        if (typeof index !== 'undefined' && this.audios[index]) {
            this.index = index;

            const audio = this.audios[this.index];

            // 更新 UI
            // 设置封面背景
            this.player.template.pic.style.backgroundImage = audio.cover ? `url('${audio.cover}')` : '';
            // 更新主题颜色
            this.player.theme(this.audios[this.index].theme || this.player.options.theme, this.index, false);
            // 更新歌曲名和歌手
            this.player.template.title.innerHTML = audio.name;
            this.player.template.author.innerHTML = audio.artist ? ' - ' + audio.artist : '';

            // 移除旧的高亮并添加新的高亮
            const light = this.player.container.getElementsByClassName('zplayer-list-light')[0];
            if (light) {
                light.classList.remove('zplayer-list-light');
            }
            this.player.container.querySelectorAll('.zplayer-list li')[this.index].classList.add('zplayer-list-light');

            // 平滑滚动到当前歌曲位置（每行 33px）
            smoothScroll(this.index * 33, 500, null, this.player.template.list);

            // 设置音频源
            this.player.setAudio(audio);

            // 切换歌词
            this.player.lrc && this.player.lrc.switch(this.index);
            this.player.lrc && this.player.lrc.update(0);

            // 设置总时长显示
            if (this.player.duration !== 1) {
                // 兼容性处理：Android 浏览器首次会输出 1
                this.player.template.dtime.innerHTML = utils.secondToTime(this.player.duration);
            }
        }
    }

    /**
     * 清空播放列表
     */
    clear() {
        // 触发清空事件
        this.player.events.trigger('listclear');

        // 重置索引
        this.index = 0;

        // 移除播放列表样式
        this.player.container.classList.remove('zplayer-withlist');

        // 暂停播放
        this.player.pause();

        // 清空歌曲数组
        this.audios = [];

        // 清空歌词
        this.player.lrc && this.player.lrc.clear();

        // 清空音频源
        this.player.audio.src = '';

        // 清空播放列表 DOM
        this.player.template.list.innerHTML = '';

        // 重置封面
        this.player.template.pic.style.backgroundImage = '';

        // 重置主题颜色
        this.player.theme(this.player.options.theme, this.index, false);

        // 重置歌曲信息
        this.player.template.title.innerHTML = 'No audio';
        this.player.template.author.innerHTML = '';

        // 重置进度条和时长
        this.player.bar.set('loaded', 0, 'width');
        this.player.template.dtime.innerHTML = utils.secondToTime(0);
    }
}

export default List;
