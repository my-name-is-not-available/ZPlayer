/**
 * Events 类 - 事件系统模块
 *
 * 提供完整的事件管理机制，支持：
 * - HTML5 Audio 原生事件的监听和触发
 * - 播放器自定义事件的监听和触发
 * - 事件回调函数的注册和执行
 */
class Events {
    /**
     * 构造函数 - 初始化事件系统
     */
    constructor() {
        // 存储所有事件及其回调函数 { eventName: [callback1, callback2, ...] }
        this.events = {};

        /**
         * HTML5 Audio 原生事件列表
         * 这些事件由 audio 元素触发，包括播放状态变化、加载进度、错误等
         */
        this.audioEvents = [
            'abort',              // 音频加载被中止
            'canplay',            // 音频可以播放
            'canplaythrough',     // 音频可以流畅播放到结束
            'durationchange',     // 音频时长变化
            'emptied',            // 音频数据被清空
            'ended',              // 音频播放结束
            'error',              // 音频加载或播放出错
            'loadeddata',         // 音频数据加载完成
            'loadedmetadata',     // 音频元数据加载完成
            'loadstart',          // 音频开始加载
            'mozaudioavailable',  // Mozilla 专用事件
            'pause',              // 音频暂停
            'play',               // 音频开始播放
            'playing',            // 音频正在播放
            'progress',           // 音频加载进度更新
            'ratechange',         // 播放速率变化
            'seeked',             // 跳转完成
            'seeking',            // 正在跳转
            'stalled',            // 音频数据加载暂停
            'suspend',            // 音频加载挂起
            'timeupdate',         // 播放时间更新
            'volumechange',       // 音量变化
            'waiting',            // 等待数据
        ];

        /**
         * 播放器自定义事件列表
         * 这些事件由播放器模块内部触发，用于通知状态变化
         */
        this.playerEvents = [
            'destroy',      // 播放器被销毁
            'listshow',     // 播放列表显示
            'listhide',     // 播放列表隐藏
            'listadd',      // 添加歌曲到列表
            'listremove',   // 从列表移除歌曲
            'listswitch',   // 切换歌曲
            'listclear',    // 清空播放列表
            'noticeshow',   // 显示通知
            'noticehide',   // 隐藏通知
            'lrcshow',      // 显示歌词
            'lrchide',      // 隐藏歌词
        ];
    }

    /**
     * 注册事件监听器
     *
     * @param {String} name - 事件名称（必须是 audioEvents 或 playerEvents 中的一个）
     * @param {Function} callback - 事件回调函数，当事件触发时会被调用
     *
     * @example
     * // 监听播放事件
     * events.on('play', () => {
     *     console.log('开始播放');
     * });
     *
     * // 监听列表切换事件
     * events.on('listswitch', (data) => {
     *     console.log('切换到第', data.index, '首歌');
     * });
     */
    on(name, callback) {
        // 检查事件名称是否有效，且回调函数必须是函数类型
        if (this.type(name) && typeof callback === 'function') {
            // 如果该事件还没有监听器，创建一个数组
            if (!this.events[name]) {
                this.events[name] = [];
            }
            // 将回调函数添加到该事件的监听器数组中
            this.events[name].push(callback);
        }
    }

    /**
     * 触发事件
     *
     * @param {String} name - 事件名称
     * @param {*} data - 传递给回调函数的数据（可选）
     *
     * @example
     * // 触发自定义事件
     * events.trigger('noticeshow', { text: '这是一条通知' });
     */
    trigger(name, data) {
        // 如果该事件有监听器，依次执行所有回调函数
        if (this.events[name] && this.events[name].length) {
            for (let i = 0; i < this.events[name].length; i++) {
                this.events[name][i](data);
            }
        }
    }

    /**
     * 验证事件类型
     *
     * @param {String} name - 事件名称
     * @return {String|null} 返回事件类型：'player' | 'audio' | null
     */
    type(name) {
        // 检查是否为播放器自定义事件
        if (this.playerEvents.indexOf(name) !== -1) {
            return 'player';
        }
        // 检查是否为 Audio 原生事件
        else if (this.audioEvents.indexOf(name) !== -1) {
            return 'audio';
        }

        // 未知事件类型
        console.error(`Unknown event name: ${name}`);
        return null;
    }
}

export default Events;
