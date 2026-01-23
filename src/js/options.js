/**
 * options 模块 - 配置处理函数
 *
 * 合并用户配置与默认配置，对音频数据进行规范化处理
 * 确保所有配置项都有合理的默认值
 *
 * @param {Object} options - 用户传入的配置对象
 * @return {Object} 处理后的配置对象
 */
export default (options) => {
    /**
     * 默认配置项
     * 包含播放器所有可配置的选项及其默认值
     */
    const defaultOption = {
        // 容器元素
        container: options.element || document.getElementsByClassName('zplayer')[0],

        // 显示模式
        mini: options.narrow || options.fixed || false,  // 迷你模式
        fixed: false,                                     // 固定模式

        // 播放控制
        autoplay: false,    // 自动播放
        mutex: true,        // 互斥播放：同时只允许一个播放器播放

        // 歌词设置
        lrcType: options.showlrc || options.lrc || 0,  // 歌词类型：0-不显示 1-字符串 2-字符串对象 3-URL

        // 音频预加载
        preload: 'metadata',  // 预加载策略：'none' | 'metadata' | 'auto'

        // 主题设置
        theme: '#b7daff',     // 主题颜色

        // 播放模式
        loop: 'all',    // 循环模式：'none' | 'one' | 'all'
        order: 'list',  // 播放顺序：'list' | 'random'

        // 音量设置
        volume: 0.7,    // 初始音量（0-1）

        // 播放列表设置
        listFolded: options.fixed,              // 列表是否折叠
        listMaxHeight: options.listmaxheight || 250,  // 列表最大高度（px）

        // 音频数据
        audio: options.music || [],  // 音频列表（兼容 music 参数）

        // 本地存储
        storageName: 'zplayer-setting',  // localStorage 键名
    };

    /**
     * 将默认配置合并到用户配置中
     * 如果用户未提供某项配置，则使用默认值
     */
    for (const defaultKey in defaultOption) {
        if (defaultOption.hasOwnProperty(defaultKey) && !options.hasOwnProperty(defaultKey)) {
            options[defaultKey] = defaultOption[defaultKey];
        }
    }

    // 确保列表最大高度是数字类型
    options.listMaxHeight = parseFloat(options.listMaxHeight);

    /**
     * 确保音频数据是数组格式
     * 如果用户传入单个对象，转换为数组
     */
    if (Object.prototype.toString.call(options.audio) !== '[object Array]') {
        options.audio = [options.audio];
    }

    /**
     * 规范化音频数据结构
     * 为每首歌曲的各个属性设置默认值
     */
    options.audio.map((item) => {
        item.name = item.name || item.title || 'Audio name';    // 歌曲名称（兼容 title）
        item.artist = item.artist || item.author || 'Audio artist'; // 歌手名称（兼容 author）
        item.cover = item.cover || item.pic;                      // 封面图片（兼容 pic）
        item.type = item.type || 'normal';                       // 音频类型
        return item;
    });

    /**
     * 如果只有一首歌且循环模式为单曲循环，自动切换为列表循环
     * 单曲循环对只有一首歌没有意义
     */
    if (options.audio.length <= 1 && options.loop === 'one') {
        options.loop = 'all';
    }

    return options;
};
