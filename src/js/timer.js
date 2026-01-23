/**
 * Timer 类 - 定时器模块
 *
 * 负责检测音频播放状态和缓冲状态
 * 目前主要功能：检测音频是否正在缓冲，显示/隐藏 loading 动画
 */
class Timer {
    /**
     * 构造函数 - 初始化定时器模块
     * @param {Object} player - 播放器实例
     */
    constructor(player) {
        this.player = player;

        // 兼容不同浏览器的 requestAnimationFrame
        window.requestAnimationFrame = (() =>
            window.requestAnimationFrame ||
            window.webkitRequestAnimationFrame ||
            window.mozRequestAnimationFrame ||
            window.oRequestAnimationFrame ||
            window.msRequestAnimationFrame ||
            function(callback) {
                // 如果不支持 requestAnimationFrame，使用 setTimeout 作为降级方案（60FPS）
                window.setTimeout(callback, 1000 / 60);
            })();

        // 定义所有定时器类型
        this.types = ['loading'];

        // 初始化所有定时器
        this.init();
    }

    /**
     * 初始化所有定时器
     */
    init() {
        this.types.forEach((item) => {
            this[`init${item}Checker`]();
        });
    }

    /**
     * 初始化缓冲检测定时器
     * 通过监控 audio.currentTime 的变化来判断是否正在缓冲数据
     */
    initloadingChecker() {
        let lastPlayPos = 0;      // 上一次播放位置
        let currentPlayPos = 0;   // 当前播放位置
        let bufferingDetected = false;  // 是否检测到缓冲中

        // 每 100ms 检测一次播放状态
        this.loadingChecker = setInterval(() => {
            // 只有启用时才检测
            if (this.enableloadingChecker) {
                currentPlayPos = this.player.audio.currentTime;

                // 检测缓冲状态：
                // 1. 当前位置等于上一次位置（没有前进）
                // 2. 音频未暂停
                // 3. 之前未检测到缓冲
                if (!bufferingDetected && currentPlayPos === lastPlayPos && !this.player.audio.paused) {
                    this.player.container.classList.add('zplayer-loading');
                    bufferingDetected = true;
                }

                // 检测缓冲结束：
                // 1. 当前位置大于上一次位置（播放继续）
                // 2. 音频未暂停
                // 3. 之前检测到缓冲
                if (bufferingDetected && currentPlayPos > lastPlayPos && !this.player.audio.paused) {
                    this.player.container.classList.remove('zplayer-loading');
                    bufferingDetected = false;
                }

                lastPlayPos = currentPlayPos;
            }
        }, 100);
    }

    /**
     * 启用指定类型的定时器
     * @param {String} type - 定时器类型，如 'loading'
     */
    enable(type) {
        this[`enable${type}Checker`] = true;

        // 如果是 fps 检测器，需要重新初始化
        if (type === 'fps') {
            this.initfpsChecker();
        }
    }

    /**
     * 禁用指定类型的定时器
     * @param {String} type - 定时器类型，如 'loading'
     */
    disable(type) {
        this[`enable${type}Checker`] = false;
    }

    /**
     * 销毁所有定时器
     * 清理资源，停止所有定时器运行
     */
    destroy() {
        this.types.forEach((item) => {
            this[`enable${item}Checker`] = false;
            // 清除定时器
            this[`${item}Checker`] && clearInterval(this[`${item}Checker`]);
        });
    }
}

export default Timer;
