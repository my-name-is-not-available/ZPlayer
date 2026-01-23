/**
 * Bar 类 - 进度条管理模块
 *
 * 负责管理播放器中所有的进度条和音量条，包括：
 * - 播放进度条（played）
 * - 加载进度条（loaded）
 * - 音量进度条（volume）
 *
 * 通过设置 DOM 元素的 width 或 height 样式属性来控制进度条的显示比例
 */
class Bar {
    /**
     * 构造函数 - 初始化进度条模块
     * @param {Object} template - Template 对象，包含所有 DOM 元素引用
     */
    constructor(template) {
        // 存储所有进度条 DOM 元素
        this.elements = {};
        this.elements.volume = template.volume;      // 音量条元素
        this.elements.played = template.played;      // 已播放进度条元素
        this.elements.loaded = template.loaded;      // 已加载进度条元素
    }

    /**
     * 设置进度条的显示比例
     *
     * @param {String} type - 进度条类型，可选值: 'volume' | 'played' | 'loaded'
     * @param {Number} percentage - 进度百分比（0-1之间的小数）
     * @param {String} direction - 进度条方向，可选值: 'width'（水平） | 'height'（垂直）
     *
     * @example
     * // 设置播放进度为 50%
     * bar.set('played', 0.5, 'width');
     *
     * // 设置音量为 70%
     * bar.set('volume', 0.7, 'height');
     */
    set(type, percentage, direction) {
        // 确保百分比在 0-1 之间
        percentage = Math.max(percentage, 0);
        percentage = Math.min(percentage, 1);
        // 将百分比转换为 CSS 样式值并应用
        this.elements[type].style[direction] = percentage * 100 + '%';
    }

    /**
     * 获取进度条的当前显示比例
     *
     * @param {String} type - 进度条类型，可选值: 'volume' | 'played' | 'loaded'
     * @param {String} direction - 进度条方向，可选值: 'width' | 'height'
     * @return {Number} 进度百分比（0-1之间的小数）
     *
     * @example
     * // 获取当前播放进度
     * const progress = bar.get('played', 'width'); // 返回如 0.5
     */
    get(type, direction) {
        return parseFloat(this.elements[type].style[direction]) / 100;
    }
}

export default Bar;
