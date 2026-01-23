/**
 * utils 模块 - 工具函数库
 *
 * 提供各种辅助函数，包括时间格式化、移动端检测、
 * localStorage 封装、事件映射、随机洗牌等
 */

// 检测是否为移动设备
const isMobile = /mobile/i.test(window.navigator.userAgent);

/**
 * 工具函数对象集合
 */
const utils = {
    /**
     * 将秒数转换为时间字符串格式
     *
     * @param {Number} second - 秒数（可以是小数）
     * @return {String} 时间字符串，格式为 "MM:SS" 或 "HH:MM:SS"
     *
     * @example
     * utils.secondToTime(65)      // 返回 "01:05"
     * utils.secondToTime(3665)    // 返回 "01:01:05"
     */
    secondToTime: (second) => {
        // 补零函数：小于 10 的数字前面加 0
        const add0 = (num) => (num < 10 ? '0' + num : '' + num);

        const hour = Math.floor(second / 3600);                    // 小时
        const min = Math.floor((second - hour * 3600) / 60);      // 分钟
        const sec = Math.floor(second - hour * 3600 - min * 60);  // 秒

        // 如果有小时，返回 HH:MM:SS，否则返回 MM:SS
        return (hour > 0 ? [hour, min, sec] : [min, sec]).map(add0).join(':');
    },

    /**
     * 移动设备检测标志
     * @type {Boolean}
     */
    isMobile: isMobile,

    /**
     * localStorage 封装对象
     * 提供简单的 set/get 接口
     */
    storage: {
        /**
         * 保存数据到 localStorage
         * @param {String} key - 键名
         * @param {String} value - 要保存的值（字符串）
         */
        set: (key, value) => {
            localStorage.setItem(key, value);
        },

        /**
         * 从 localStorage 获取数据
         * @param {String} key - 键名
         * @return {String|null} 存储的值，如果不存在则返回 null
         */
        get: (key) => localStorage.getItem(key),
    },

    /**
     * 事件名称映射表
     * 根据设备类型自动选择合适的事件名称
     */
    nameMap: {
        dragStart: isMobile ? 'touchstart' : 'mousedown',  // 拖拽开始
        dragMove: isMobile ? 'touchmove' : 'mousemove',    // 拖拽中
        dragEnd: isMobile ? 'touchend' : 'mouseup',        // 拖拽结束
    },

    /**
     * 生成随机播放顺序
     * 使用 Fisher–Yates 洗牌算法
     *
     * @param {Number} length - 数组长度（歌曲数量）
     * @return {Array} 随机排列的索引数组
     *
     * @example
     * utils.randomOrder(5)  // 可能返回 [3, 0, 4, 2, 1]
     */
    randomOrder: (length) => {
        /**
         * Fisher–Yates 洗牌算法
         * 从后向前，每次随机交换当前位置和一个随机位置
         *
         * @param {Array} arr - 要打乱的数组
         * @return {Array} 打乱后的数组
         */
        function shuffle(arr) {
            for (let i = arr.length - 1; i >= 0; i--) {
                // 生成 0 到 i 之间的随机索引
                const randomIndex = Math.floor(Math.random() * (i + 1));
                // 交换元素
                const itemAtIndex = arr[randomIndex];
                arr[randomIndex] = arr[i];
                arr[i] = itemAtIndex;
            }
            return arr;
        }

        // 创建一个 [0, 1, 2, ..., length-1] 的数组并打乱
        return shuffle(
            [...Array(length)].map(function(item, i) {
                return i;
            })
        );
    },
};

export default utils;
