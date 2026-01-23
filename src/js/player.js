import Promise from 'promise-polyfill';

import utils from './utils';
import Icons from './icons';
import handleOption from './options';
import Template from './template';
import Bar from './bar';
import Storage from './storage';
import Lrc from './lrc';
import Controller from './controller';
import Timer from './timer';
import Events from './events';
import List from './list';

/**
 * 存储所有 ZPlayer 实例的数组
 * 用于实现互斥播放功能（多个播放器同时存在时，只有一个在播放）
 */
const instances = [];

/**
 * ZPlayer 类 - 音频播放器主类
 *
 * 提供完整的音频播放功能，包括：
 * - 音频播放控制（播放、暂停、跳转等）
 * - 播放列表管理
 * - 歌词显示与同步
 * - 进度条控制
 * - 音量控制
 * - 多种播放模式（列表循环、单曲循环、随机播放等）
 */
class ZPlayer {
    /**
     * ZPlayer 构造函数
     *
     * @param {Object} options - 配置选项，详见 README 文档
     * @constructor
     */
    constructor(options) {
        // 处理并验证用户提供的配置选项
        this.options = handleOption(options);

        // 保存播放器容器 DOM 元素
        this.container = this.options.container;

        // 播放器状态标志
        this.paused = true;                      // 是否暂停
        this.playedPromise = Promise.resolve(); // 播放 Promise（用于处理异步播放）
        this.mode = 'normal';                   // 显示模式：'normal' | 'mini'
        this.lrcRafId = null;                   // 歌词更新动画帧 ID
        this.isUpdateLrc = false;               // 是否正在更新歌词

        // 生成随机播放顺序数组
        this.randomOrder = utils.randomOrder(this.options.audio.length);

        // 根据配置添加相应的 CSS 类名
        this.container.classList.add('zplayer');
        if (this.options.lrcType && !this.options.fixed) {
            this.container.classList.add('zplayer-withlrc');  // 有歌词
        }
        if (this.options.audio.length > 1) {
            this.container.classList.add('zplayer-withlist');  // 有播放列表
        }
        if (utils.isMobile) {
            this.container.classList.add('zplayer-mobile');    // 移动端
        }

        // 判断是否为窄屏模式（宽度小于等于 300px）
        this.arrow = this.container.offsetWidth <= 300;
        if (this.arrow) {
            this.container.classList.add('zplayer-arrow');
        }

        // 保存歌词内容到音频配置中（当 lrcType 为 2 或 true 时）
        if (this.options.lrcType === 2 || this.options.lrcType === true) {
            const lrcEle = this.container.getElementsByClassName('zplayer-lrc-content');
            for (let i = 0; i < lrcEle.length; i++) {
                if (this.options.audio[i]) {
                    this.options.audio[i].lrc = lrcEle[i].innerHTML;
                }
            }
        }

        // 初始化模板渲染器
        this.template = new Template({
            container: this.container,
            options: this.options,
            randomOrder: this.randomOrder,
        });

        // 处理固定模式
        if (this.options.fixed) {
            this.container.classList.add('zplayer-fixed');
            this.template.body.style.width = this.template.body.offsetWidth - 18 + 'px';
        }

        // 处理迷你模式
        if (this.options.mini) {
            this.setMode('mini');
            this.template.info.style.display = 'block';
        }

        // 窄屏样式调整
        if (this.template.info.offsetWidth < 200) {
            this.template.time.classList.add('zplayer-time-narrow');
        }

        // 初始化歌词模块
        if (this.options.lrcType) {
            this.lrc = new Lrc({
                container: this.template.lrc,
                async: this.options.lrcType === 3,  // 是否异步加载歌词
                player: this,
                wordsLrcEn: this.options.wordsLrcEn, // 是否启用英文逐字歌词
            });
        }

        // 初始化各个功能模块
        this.events = new Events();          // 事件系统
        this.storage = new Storage(this);    // 本地存储
        this.bar = new Bar(this.template);   // 进度条
        this.controller = new Controller(this); // 控制器
        this.timer = new Timer(this);        // 计时器
        this.list = new List(this);          // 播放列表

        // 初始化 Audio 元素并绑定事件
        this.initAudio();
        this.bindEvents();

        // 根据播放模式选择初始歌曲
        if (this.options.order === 'random') {
            this.list.switch(this.randomOrder[0]);  // 随机模式
        } else {
            this.list.switch(0);                     // 列表模式，选择第一首
        }

        // 自动播放
        if (this.options.autoplay) {
            this.play();
        }

        // 将当前实例添加到全局实例数组
        instances.push(this);
    }

    /**
     * 更新歌词显示（使用 requestAnimationFrame 实现平滑更新）
     *
     * 该方法会在每一帧被调用，实时更新歌词的高亮和滚动位置
     */
    updateLrc() {
        // 如果不需要更新歌词，清除动画帧并退出
        if (!this.isUpdateLrc) {
            this.lrcRafId = null;
            return;
        }

        // 如果正在拖拽进度条，暂停歌词更新
        if (this.disableTimeupdate) {
            this.rafId = requestAnimationFrame(this.updateLrc.bind(this));
            return;
        }

        // 更新歌词显示
        this.lrc && this.lrc.update();

        // 请求下一帧动画
        this.rafId = requestAnimationFrame(this.updateLrc.bind(this));
    }
    /**
     * 初始化 Audio 元素
     * 创建 audio 标签并设置预加载策略，绑定所有原生事件
     */
    initAudio() {
        // 创建 Audio 元素
        this.audio = document.createElement('audio');
        // 设置预加载策略（auto | metadata | none）
        this.audio.preload = this.options.preload;

        // 为所有 Audio 原生事件添加监听器，触发时通过事件系统转发
        for (let i = 0; i < this.events.audioEvents.length; i++) {
            this.audio.addEventListener(this.events.audioEvents[i], (e) => {
                this.events.trigger(this.events.audioEvents[i], e);
            });
        }

        // 从本地存储恢复音量设置
        this.volume(this.storage.get('volume'), true);
    }

    /**
     * 绑定播放器事件监听器
     *
     * 处理各种播放状态事件，包括：
     * - 播放/暂停状态变化
     * - 时间更新和进度条更新
     * - 加载进度显示
     * - 错误处理
     * - 自动播放下一首
     */
    bindEvents() {
        // 监听播放事件
        this.on('play', () => {
            if (this.paused) {
                this.setUIPlaying();  // 更新 UI 为播放状态
            }
        });

        // 监听暂停事件
        this.on('pause', () => {
            if (!this.paused) {
                this.setUIPaused();  // 更新 UI 为暂停状态
            }
        });

        // 监听时间更新事件
        this.on('timeupdate', () => {
            if (!this.disableTimeupdate) {
                // 更新播放进度条
                this.bar.set('played', this.audio.currentTime / this.duration, 'width');
                // 更新当前播放时间显示
                const currentTime = utils.secondToTime(this.audio.currentTime);
                if (this.template.ptime.innerHTML !== currentTime) {
                    this.template.ptime.innerHTML = currentTime;
                }
            }
        });

        // 监听音频时长变化事件（元数据已加载或发生变化）
        this.on('durationchange', () => {
            if (this.duration !== 1) {
                // 兼容性处理：Android 浏览器首次会输出 1
                this.template.dtime.innerHTML = utils.secondToTime(this.duration);
            }
        });

        // 监听元数据加载完成事件（此时可以跳转播放）
        this.on('loadedmetadata', () => {
            this.seek(0);  // 跳转到开头
            if (!this.paused) {
                this.audio.play();  // 如果之前是播放状态，继续播放
            }
        });

        // 监听可以播放事件（更新已加载缓冲进度条）
        this.on('canplay', () => {
            const percentage = this.audio.buffered.length ? this.audio.buffered.end(this.audio.buffered.length - 1) / this.duration : 0;
            this.bar.set('loaded', percentage, 'width');
        });
        // 监听加载进度事件
        this.on('progress', () => {
            const percentage = this.audio.buffered.length ? this.audio.buffered.end(this.audio.buffered.length - 1) / this.duration : 0;
            this.bar.set('loaded', percentage, 'width');
        });

        // 监听错误事件
        let skipTime;
        this.on('error', () => {
            if (this.list.audios.length > 1) {
                // 多首歌曲时，显示错误提示并在 2 秒后自动跳过
                this.notice('An audio error has occurred, player will skip forward in 2 seconds.');
                skipTime = setTimeout(() => {
                    this.skipForward();
                    if (!this.paused) {
                        this.play();
                    }
                }, 2000);
            } else if (this.list.audios.length === 1) {
                // 只有一首歌曲时，仅显示错误提示
                this.notice('An audio error has occurred.');
            }
        });
        // 如果用户切换了歌曲，取消自动跳过计时器
        this.events.on('listswitch', () => {
            skipTime && clearTimeout(skipTime);
        });

        // 监听播放结束事件（处理多首歌曲的自动播放）
        this.on('ended', () => {
            if (this.options.loop === 'none') {
                // 不循环模式
                if (this.options.order === 'list') {
                    // 列表顺序：播放下一首或停止
                    if (this.list.index < this.list.audios.length - 1) {
                        this.list.switch((this.list.index + 1) % this.list.audios.length);
                        this.play();
                    } else {
                        this.list.switch((this.list.index + 1) % this.list.audios.length);
                        this.pause();
                    }
                } else if (this.options.order === 'random') {
                    // 随机顺序：播放下一首或停止
                    if (this.randomOrder.indexOf(this.list.index) < this.randomOrder.length - 1) {
                        this.list.switch(this.nextIndex());
                        this.play();
                    } else {
                        this.list.switch(this.nextIndex());
                        this.pause();
                    }
                }
            } else if (this.options.loop === 'one') {
                // 单曲循环
                this.list.switch(this.list.index);
                this.play();
            } else if (this.options.loop === 'all') {
                // 全部循环
                this.skipForward();
                this.play();
            }
        });
    }

    /**
     * 设置要播放的音频
     *
     * 支持多种音频类型：
     * - normal: 普通音频文件（mp3, ogg, wav 等）
     * - hls: HTTP Live Streaming (m3u8)
     * - 自定义类型：通过 customAudioType 配置
     *
     * @param {Object} audio - 音频对象，包含 url, type 等属性
     */
    setAudio(audio) {
        // 如果存在 HLS 实例，先销毁
        if (this.hls) {
            this.hls.destroy();
            this.hls = null;
        }

        let type = audio.type;

        // 处理自定义音频类型
        if (this.options.customAudioType && this.options.customAudioType[type]) {
            if (Object.prototype.toString.call(this.options.customAudioType[type]) === '[object Function]') {
                this.options.customAudioType[type](this.audio, audio, this);
            } else {
                console.error(`Illegal customType: ${type}`);
            }
        } else {
            // 自动检测音频类型
            if (!type || type === 'auto') {
                if (/m3u8(#|\?|$)/i.exec(audio.url)) {
                    type = 'hls';   // 检测到 m3u8 格式
                } else {
                    type = 'normal';
                }
            }

            // 处理 HLS 流媒体
            if (type === 'hls') {
                if (window.Hls.isSupported()) {
                    // 使用 hls.js 库
                    this.hls = new window.Hls();
                    this.hls.loadSource(audio.url);
                    this.hls.attachMedia(this.audio);
                } else if (this.audio.canPlayType('application/x-mpegURL') || this.audio.canPlayType('application/vnd.apple.mpegURL')) {
                    // 原生支持 HLS（如 Safari）
                    this.audio.src = audio.url;
                } else {
                    this.notice('Error: HLS is not supported.');
                }
            } else if (type === 'normal') {
                // 普通音频文件
                this.audio.src = audio.url;
            }
        }
    }

    /**
     * 设置播放器主题颜色
     *
     * @param {String} color - 主题颜色（十六进制或颜色名）
     * @param {Number} index - 歌曲索引，默认为当前歌曲
     * @param {Boolean} isReset - 是否更新歌曲配置中的主题，默认为 true
     */
    theme(color = this.list.audios[this.list.index].theme || this.options.theme, index = this.list.index, isReset = true) {
        // 如果需要，更新歌曲配置中的主题颜色
        if (isReset) {
            this.list.audios[index] && (this.list.audios[index].theme = color);
        }

        // 更新列表中对应歌曲的指示器颜色
        this.template.listCurs[index] && (this.template.listCurs[index].style.backgroundColor = color);

        // 如果是当前歌曲，更新播放器各元素的颜色
        if (index === this.list.index) {
            this.template.pic.style.backgroundColor = color;   // 封面背景
            this.template.played.style.background = color;    // 已播放进度
            this.template.thumb.style.background = color;     // 进度滑块
            this.template.volume.style.background = color;    // 音量进度
        }
    }

    /**
     * 跳转到指定播放位置
     *
     * @param {Number} time - 要跳转的时间（秒）
     */
    seek(time) {
        // 限制时间范围在 0 到总时长之间
        time = Math.max(time, 0);
        time = Math.min(time, this.duration);

        // 设置音频当前播放时间
        this.audio.currentTime = time;

        // 更新进度条和时间显示
        this.bar.set('played', time / this.duration, 'width');
        this.template.ptime.innerHTML = utils.secondToTime(time);
    }

    /**
     * 获取音频总时长
     * @return {Number} 音频总时长（秒）
     */
    get duration() {
        return isNaN(this.audio.duration) ? 0 : this.audio.duration;
    }

    /**
     * 设置 UI 为播放状态
     * 更新播放按钮图标、启动加载动画、处理互斥播放
     */
    setUIPlaying() {
        if (this.paused) {
            this.paused = false;

            // 更新播放/暂停按钮状态和图标
            this.template.button.classList.remove('zplayer-play');
            this.template.button.classList.add('zplayer-pause');
            this.template.button.innerHTML = '';
            setTimeout(() => {
                this.template.button.innerHTML = Icons.pause;  // 暂停图标
            }, 100);
            this.template.skipPlayButton.innerHTML = Icons.pause;
        }

        // 启用加载动画
        this.timer.enable('loading');

        // 互斥播放：暂停其他所有播放器实例
        if (this.options.mutex) {
            for (let i = 0; i < instances.length; i++) {
                if (this !== instances[i]) {
                    instances[i].pause();
                }
            }
        }
    }

    /**
     * 开始播放音频
     */
    play() {
        // 先更新 UI 状态
        this.setUIPlaying();

        // 调用 Audio API 播放
        const playPromise = this.audio.play();
        if (playPromise) {
            playPromise.catch((e) => {
                console.warn(e);
                // 如果因为用户没有交互而被拒绝播放，恢复暂停状态
                if (e.name === 'NotAllowedError') {
                    this.setUIPaused();
                }
            });
        }
    }

    /**
     * 设置 UI 为暂停状态
     * 更新播放按钮图标、停止加载动画
     */
    setUIPaused() {
        if (!this.paused) {
            this.paused = true;

            // 更新播放/暂停按钮状态和图标
            this.template.button.classList.remove('zplayer-pause');
            this.template.button.classList.add('zplayer-play');
            this.template.button.innerHTML = '';
            setTimeout(() => {
                this.template.button.innerHTML = Icons.play;  // 播放图标
            }, 100);
            this.template.skipPlayButton.innerHTML = Icons.play;
        }

        // 停止加载动画
        this.container.classList.remove('zplayer-loading');
        this.timer.disable('loading');
    }

    /**
     * 暂停播放
     */
    pause() {
        this.setUIPaused();
        this.audio.pause();
    }

    /**
     * 根据音量切换音量图标
     */
    switchVolumeIcon() {
        if (this.volume() >= 0.95) {
            this.template.volumeButton.innerHTML = Icons.volumeUp;    // 大音量
        } else if (this.volume() > 0) {
            this.template.volumeButton.innerHTML = Icons.volumeDown;  // 小音量
        } else {
            this.template.volumeButton.innerHTML = Icons.volumeOff;    // 静音
        }
    }

    /**
     * 设置或获取音量
     *
     * @param {Number} percentage - 音量百分比（0-1），不传则返回当前音量
     * @param {Boolean} nostorage - 是否不保存到本地存储
     * @return {Number} 当前音量（0-1）
     */
    volume(percentage, nostorage) {
        percentage = parseFloat(percentage);

        // 如果传入了有效的音量值，进行设置
        if (!isNaN(percentage)) {
            // 限制音量范围在 0-1 之间
            percentage = Math.max(percentage, 0);
            percentage = Math.min(percentage, 1);

            // 更新音量进度条
            this.bar.set('volume', percentage, 'height');

            // 保存到本地存储
            if (!nostorage) {
                this.storage.set('volume', percentage);
            }

            // 设置音频音量
            this.audio.volume = percentage;

            // 如果之前是静音状态，取消静音
            if (this.audio.muted) {
                this.audio.muted = false;
            }

            // 更新音量图标
            this.switchVolumeIcon();
        }

        // 返回当前音量（静音时返回 0）
        return this.audio.muted ? 0 : this.audio.volume;
    }

    /**
     * 绑定事件监听器
     *
     * @param {String} name - 事件名称
     * @param {Function} callback - 回调函数
     */
    on(name, callback) {
        this.events.on(name, callback);
    }

    /**
     * 切换播放/暂停状态
     * 根据当前状态决定播放还是暂停
     */
    toggle() {
        if (this.template.button.classList.contains('zplayer-play')) {
            // 当前是播放图标，开始播放
            this.play();
            // 启动歌词更新
            if (!this.isUpdateLrc) {
                this.isUpdateLrc = true;
                this.lrcRafId = requestAnimationFrame(this.updateLrc.bind(this));
            }
        } else if (this.template.button.classList.contains('zplayer-pause')) {
            // 当前是暂停图标，暂停播放
            this.pause();
            // 停止歌词更新
            this.isUpdateLrc = false;
            if (this.lrcRafId !== null) {
                cancelAnimationFrame(this.lrcRafId);
                this.lrcRafId = null;
            }
        }
    }

    /**
     * 切换到指定歌曲（已废弃，请使用 list.switch）
     * @deprecated
     */
    switchAudio(index) {
        this.list.switch(index);
    }

    /**
     * 添加歌曲到播放列表（已废弃，请使用 list.add）
     * @deprecated
     */
    addAudio(audios) {
        this.list.add(audios);
    }

    /**
     * 从播放列表移除歌曲（已废弃，请使用 list.remove）
     * @deprecated
     */
    removeAudio(index) {
        this.list.remove(index);
    }

    /**
     * 销毁播放器实例
     * 清理所有资源、移除 DOM 元素、取消事件监听
     */
    destroy() {
        // 从全局实例数组中移除
        instances.splice(instances.indexOf(this), 1);

        // 停止播放
        this.pause();

        // 清空容器内容
        this.container.innerHTML = '';

        // 释放音频资源
        this.audio.src = '';

        // 销毁计时器
        this.timer.destroy();

        // 触发销毁事件
        this.events.trigger('destroy');
    }

    /**
     * 设置播放器显示模式
     *
     * @param {String} mode - 模式类型：'normal' | 'mini'
     */
    setMode(mode = 'normal') {
        this.mode = mode;
        if (mode === 'mini') {
            this.container.classList.add('zplayer-narrow');
        } else if (mode === 'normal') {
            this.container.classList.remove('zplayer-narrow');
        }
    }

    /**
     * 显示通知提示
     *
     * @param {String} text - 通知文本内容
     * @param {Number} time - 显示时长（毫秒），默认 2000
     * @param {Number} opacity - 透明度，默认 0.8
     */
    notice(text, time = 2000, opacity = 0.8) {
        // 设置通知内容和透明度
        this.template.notice.innerHTML = text;
        this.template.notice.style.opacity = opacity;

        // 清除之前的定时器
        if (this.noticeTime) {
            clearTimeout(this.noticeTime);
        }

        // 触发通知显示事件
        this.events.trigger('noticeshow', {
            text: text,
        });

        // 设置自动隐藏定时器
        if (time) {
            this.noticeTime = setTimeout(() => {
                this.template.notice.style.opacity = 0;
                this.events.trigger('noticehide');
            }, time);
        }
    }

    /**
     * 获取上一首歌曲的索引
     * @return {Number} 上一首歌曲的索引
     */
    prevIndex() {
        if (this.list.audios.length > 1) {
            if (this.options.order === 'list') {
                // 列表顺序：循环到上一首
                return this.list.index - 1 < 0 ? this.list.audios.length - 1 : this.list.index - 1;
            } else if (this.options.order === 'random') {
                // 随机顺序：根据随机顺序数组获取上一首
                const index = this.randomOrder.indexOf(this.list.index);
                if (index === 0) {
                    return this.randomOrder[this.randomOrder.length - 1];
                } else {
                    return this.randomOrder[index - 1];
                }
            }
        } else {
            return 0;  // 只有一首歌时返回 0
        }
    }

    /**
     * 获取下一首歌曲的索引
     * @return {Number} 下一首歌曲的索引
     */
    nextIndex() {
        if (this.list.audios.length > 1) {
            if (this.options.order === 'list') {
                // 列表顺序：循环到下一首
                return (this.list.index + 1) % this.list.audios.length;
            } else if (this.options.order === 'random') {
                // 随机顺序：根据随机顺序数组获取下一首
                const index = this.randomOrder.indexOf(this.list.index);
                if (index === this.randomOrder.length - 1) {
                    return this.randomOrder[0];
                } else {
                    return this.randomOrder[index + 1];
                }
            }
        } else {
            return 0;  // 只有一首歌时返回 0
        }
    }

    /**
     * 切换到上一首歌曲
     */
    skipBack() {
        this.list.switch(this.prevIndex());
    }

    /**
     * 切换到下一首歌曲
     */
    skipForward() {
        this.list.switch(this.nextIndex());
    }

    /**
     * 获取播放器版本号
     * @return {String} 版本号
     */
    static get version() {
        /* global APLAYER_VERSION */
        return APLAYER_VERSION;
    }
}

export default ZPlayer;
