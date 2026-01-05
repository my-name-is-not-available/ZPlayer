import Icons from './icons';
import tplPlayer from '../template/player.art';

class Template {
    constructor(options) {
        this.container = options.container;
        this.options = options.options;
        this.randomOrder = options.randomOrder;
        this.init();
    }

    init() {
        let cover = '';
        if (this.options.audio.length) {
            if (this.options.order === 'random') {
                cover = this.options.audio[this.randomOrder[0]].cover;
            } else {
                cover = this.options.audio[0].cover;
            }
        }

        this.container.innerHTML = tplPlayer({
            options: this.options,
            icons: Icons,
            cover: cover,
            getObject: (obj) => obj,
        });

        this.lrc = this.container.querySelector('.zplayer-lrc-contents');
        this.lrcWrap = this.container.querySelector('.zplayer-lrc');
        this.ptime = this.container.querySelector('.zplayer-ptime');
        this.info = this.container.querySelector('.zplayer-info');
        this.time = this.container.querySelector('.zplayer-time');
        this.barWrap = this.container.querySelector('.zplayer-bar-wrap');
        this.button = this.container.querySelector('.zplayer-button');
        this.body = this.container.querySelector('.zplayer-body');
        this.list = this.container.querySelector('.zplayer-list');
        this.listCurs = this.container.querySelectorAll('.zplayer-list-cur');
        this.played = this.container.querySelector('.zplayer-played');
        this.loaded = this.container.querySelector('.zplayer-loaded');
        this.thumb = this.container.querySelector('.zplayer-thumb');
        this.volume = this.container.querySelector('.zplayer-volume');
        this.volumeBar = this.container.querySelector('.zplayer-volume-bar');
        this.volumeButton = this.container.querySelector('.zplayer-time button');
        this.volumeBarWrap = this.container.querySelector('.zplayer-volume-bar-wrap');
        this.loop = this.container.querySelector('.zplayer-icon-loop');
        this.order = this.container.querySelector('.zplayer-icon-order');
        this.menu = this.container.querySelector('.zplayer-icon-menu');
        this.pic = this.container.querySelector('.zplayer-pic');
        this.title = this.container.querySelector('.zplayer-title');
        this.author = this.container.querySelector('.zplayer-author');
        this.dtime = this.container.querySelector('.zplayer-dtime');
        this.notice = this.container.querySelector('.zplayer-notice');
        this.miniSwitcher = this.container.querySelector('.zplayer-miniswitcher');
        this.skipBackButton = this.container.querySelector('.zplayer-icon-back');
        this.skipForwardButton = this.container.querySelector('.zplayer-icon-forward');
        this.skipPlayButton = this.container.querySelector('.zplayer-icon-play');
        this.lrcButton = this.container.querySelector('.zplayer-icon-lrc');
    }
}

export default Template;
