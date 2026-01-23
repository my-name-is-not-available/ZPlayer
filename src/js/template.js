import Icons from './icons';
import tplPlayer from '../template/player.art';

/**
 * Template 类 - 模板初始化模块
 *
 * 负责使用 art-template 渲染播放器的 DOM 结构
 * 并缓存所有 DOM 元素引用，供其他模块使用
 */
class Template {
    /**
     * 构造函数 - 初始化模板模块
     * @param {Object} options - 配置对象
     * @param {HTMLElement} options.container - 播放器容器元素
     * @param {Object} options.options - 播放器配置选项
     * @param {Array} options.randomOrder - 随机播放顺序数组
     */
    constructor(options) {
        this.container = options.container;      // 容器元素
        this.options = options.options;          // 配置选项
        this.randomOrder = options.randomOrder;  // 随机顺序数组
        this.init();
    }

    /**
     * 初始化模板和 DOM 元素
     */
    init() {
        // 确定初始显示的封面图片
        let cover = '';
        if (this.options.audio.length) {
            if (this.options.order === 'random') {
                // 如果是随机播放模式，使用随机顺序第一首歌的封面
                cover = this.options.audio[this.randomOrder[0]].cover;
            } else {
                // 否则使用第一首歌的封面
                cover = this.options.audio[0].cover;
            }
        }

        // 使用 art-template 渲染播放器 HTML 结构
        this.container.innerHTML = tplPlayer({
            options: this.options,   // 配置选项
            icons: Icons,           // 图标资源
            cover: cover,           // 封面图片 URL
            getObject: (obj) => obj, // 辅助函数，用于模板中访问对象属性
        });

        // ===== 缓存所有 DOM 元素引用 =====

        // 歌词相关
        this.lrc = this.container.querySelector('.zplayer-lrc-contents');    // 歌词内容容器
        this.lrcWrap = this.container.querySelector('.zplayer-lrc');          // 歌词外层容器

        // 时间显示相关
        this.ptime = this.container.querySelector('.zplayer-ptime');         // 已播放时间
        this.dtime = this.container.querySelector('.zplayer-dtime');         // 总时长
        this.time = this.container.querySelector('.zplayer-time');           // 时间区域

        // 信息显示
        this.info = this.container.querySelector('.zplayer-info');           // 信息区域
        this.title = this.container.querySelector('.zplayer-title');         // 歌曲标题
        this.author = this.container.querySelector('.zplayer-author');       // 歌手名称

        // 封面和按钮
        this.pic = this.container.querySelector('.zplayer-pic');             // 封面图片
        this.button = this.container.querySelector('.zplayer-button');       // 播放/暂停按钮
        this.menu = this.container.querySelector('.zplayer-icon-menu');      // 菜单按钮（列表）

        // 进度条相关
        this.barWrap = this.container.querySelector('.zplayer-bar-wrap');    // 进度条容器
        this.played = this.container.querySelector('.zplayer-played');       // 已播放进度
        this.loaded = this.container.querySelector('.zplayer-loaded');       // 已加载进度
        this.thumb = this.container.querySelector('.zplayer-thumb');         // 进度条拖拽滑块

        // 音量相关
        this.volume = this.container.querySelector('.zplayer-volume');       // 音量进度条
        this.volumeBar = this.container.querySelector('.zplayer-volume-bar'); // 音量条
        this.volumeButton = this.container.querySelector('.zplayer-time button');    // 音量按钮
        this.volumeBarWrap = this.container.querySelector('.zplayer-volume-bar-wrap'); // 音量条容器

        // 播放控制相关
        this.loop = this.container.querySelector('.zplayer-icon-loop');      // 循环模式按钮
        this.order = this.container.querySelector('.zplayer-icon-order');    // 播放顺序按钮
        this.miniSwitcher = this.container.querySelector('.zplayer-miniswitcher'); // 迷你模式切换按钮

        // 播放列表相关
        this.list = this.container.querySelector('.zplayer-list');           // 播放列表容器
        this.listCurs = this.container.querySelectorAll('.zplayer-list-cur'); // 列表中的当前播放指示器

        // 跳转按钮
        this.skipBackButton = this.container.querySelector('.zplayer-icon-back');     // 上一首按钮
        this.skipForwardButton = this.container.querySelector('.zplayer-icon-forward'); // 下一首按钮
        this.skipPlayButton = this.container.querySelector('.zplayer-icon-play');      // 跳转播放按钮

        // 歌词按钮
        this.lrcButton = this.container.querySelector('.zplayer-icon-lrc');    // 显示/隐藏歌词按钮

        // 通知
        this.notice = this.container.querySelector('.zplayer-notice');         // 通知提示
        this.body = this.container.querySelector('.zplayer-body');            // 主体区域
    }
}

export default Template;
