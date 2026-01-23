import utils from './utils';

/**
 * Storage 类 - 本地存储管理模块
 *
 * 封装 localStorage，用于持久化保存用户配置和状态
 * 主要保存：音量设置等用户偏好
 */
class Storage {
    /**
     * 构造函数 - 初始化存储模块
     * @param {Object} player - 播放器实例
     */
    constructor(player) {
        // localStorage 的键名，默认为 'zplayer-setting'
        this.storageName = player.options.storageName;

        // 从 localStorage 读取已保存的数据
        this.data = JSON.parse(utils.storage.get(this.storageName));

        // 如果没有保存过数据，初始化为空对象
        if (!this.data) {
            this.data = {};
        }

        // 如果没有保存过音量设置，使用默认音量
        this.data.volume = this.data.volume || player.options.volume;
    }

    /**
     * 获取存储的值
     *
     * @param {String} key - 键名
     * @return {*} 存储的值
     *
     * @example
     * // 获取音量设置
     * const volume = storage.get('volume');
     */
    get(key) {
        return this.data[key];
    }

    /**
     * 设置存储的值
     *
     * @param {String} key - 键名
     * @param {*} value - 要存储的值
     *
     * @example
     * // 保存音量设置
     * storage.set('volume', 0.8);
     */
    set(key, value) {
        this.data[key] = value;
        // 将整个数据对象序列化为 JSON 字符串并存入 localStorage
        utils.storage.set(this.storageName, JSON.stringify(this.data));
    }
}

export default Storage;
