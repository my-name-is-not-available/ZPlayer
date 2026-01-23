import tplLrc from '../template/lrc.art';

/**
 * Lrc 类 - 歌词显示与同步模块
 *
 * 负责歌词的解析、显示和同步滚动，支持：
 * - 普通歌词（按行同步）
 * - 逐字歌词（每个字独立高亮）
 * - 异步加载歌词文件
 * - 多时间标签解析（同一行多个时间点）
 */
class Lrc {
    /**
     * 构造函数
     * @param {Object} options - 配置选项
     * @param {HTMLElement} options.container - 歌词容器 DOM 元素
     * @param {Boolean} options.async - 是否异步加载歌词文件
     * @param {ZPlayer} options.player - 播放器实例
     * @param {Boolean} options.wordsLrcEn - 是否启用英文逐字歌词
     */
    constructor(options) {
        this.container = options.container;      // 歌词容器
        this.async = options.async;            // 是否异步加载
        this.player = options.player;          // 播放器实例
        this.wordsLrcEn = options.wordsLrcEn;   // 英文逐字歌词开关
        this.parsed = [];                      // 解析后的歌词数组（每首歌曲对应一个元素）
        this.index = 0;                        // 当前高亮的歌词行索引
        this.indexWords = 0;                   // 当前高亮的字索引（逐字歌词）
        this.current = [];                     // 当前歌曲的解析结果
    }

    /**
     * 显示歌词
     */
    show() {
        this.player.events.trigger('lrcshow');
        this.player.template.lrcWrap.classList.remove('zplayer-lrc-hide');
    }

    /**
     * 隐藏歌词
     */
    hide() {
        this.player.events.trigger('lrchide');
        this.player.template.lrcWrap.classList.add('zplayer-lrc-hide');
    }

    /**
     * 切换歌词的显示/隐藏状态
     */
    toggle() {
        if (this.player.template.lrcWrap.classList.contains('zplayer-lrc-hide')) {
            this.show();
        } else {
            this.hide();
        }
    }

    /**
     * 根据当前播放时间更新歌词高亮和滚动位置
     * @param {number} currentTime - 音频当前播放时间（单位：秒）
     */
    update(currentTime = this.player.audio.currentTime) {
        this.current.forEach((item, index) => {
            if (currentTime >= item[0]) {
                this.index = index;
            }
        });

        const allDomLines = this.container.querySelectorAll('.zplayer-lrc-line');
        allDomLines.forEach((line, idx) => {
            const isActive = (idx === this.index);
            line.classList.toggle('zplayer-lrc-current', isActive);

            const domWords = line.querySelectorAll('.zplayer-lrc-word');
            domWords.forEach(word => {
                const wTime = parseFloat(word.dataset.time);
                if (currentTime >= wTime) {
                    word.classList.add('zplayer-lrc-current-word');
                } else {
                    word.classList.remove('zplayer-lrc-current-word');
                }
            });
        });

        // 滚动歌词容器，使当前歌词居中或对齐（每行高度假设为 16px）
        this.container.style.transform = `translateY(${-this.index * 16}px)`;
        this.container.style.webkitTransform = `translateY(${-this.index * 16}px)`;
    }

    /**
     * 切换到指定索引的歌词
     * 支持同步解析和异步加载两种模式
     *
     * @param {Number} index - 歌曲索引
     */
    switch(index) {
        // 如果该歌曲的歌词尚未解析
        if (!this.parsed[index]) {
            if (!this.async) {
                // 同步模式：直接解析歌词字符串
                if (this.player.list.audios[index].lrc) {
                    this.parsed[index] = this.parse(this.player.list.audios[index].lrc);
                } else {
                    // 没有歌词时显示提示
                    this.parsed[index] = [[0, [[0, 'Not available']]]];
                }
            } else {
                // 异步模式：通过 XHR 请求歌词文件
                // 先显示加载状态
                this.parsed[index] = [[0, [[0, 'Loading']]]];

                const xhr = new XMLHttpRequest();
                xhr.onreadystatechange = () => {
                    // 请求完成且仍然是当前歌曲
                    if (index === this.player.list.index && xhr.readyState === 4) {
                        if ((xhr.status >= 200 && xhr.status < 300) || xhr.status === 304) {
                            // 请求成功，解析歌词
                            this.parsed[index] = this.parse(xhr.responseText);
                        } else {
                            // 请求失败，显示错误提示
                            this.player.notice(`LRC file request fails: status ${xhr.status}`);
                            this.parsed[index] = [[0, [[0, 'Not available']]]];
                        }

                        // 渲染歌词并更新显示
                        this.container.innerHTML = tplLrc({
                            lyrics: this.parsed[index],
                        });
                        this.update(0);
                        this.current = this.parsed[index];
                    }
                };

                // 发起请求
                const apiurl = this.player.list.audios[index].lrc;
                xhr.open('get', apiurl, true);
                xhr.send(null);
            }
        }

        // 渲染歌词到容器
        this.container.innerHTML = tplLrc({
            lyrics: this.parsed[index],
        });

        // 更新当前歌词引用
        this.current = this.parsed[index];

        // 初始化歌词显示位置
        this.update(0);
    }

    /**
     * 解析 LRC 歌词字符串，支持多个时间标签（包括同一行多个 [mm:ss.xx] 格式的时间标签）
     *
     * @param {String} lrc_s - LRC 歌词字符串，格式示例如下：
     *   [mm:ss]歌词内容
     *   [mm:ss.xx]歌词内容
     *   [mm:ss.xxx]歌词内容
     *   [mm:ss.xx][mm:ss.xx]歌词内容[mm:ss.xx]歌词内容
     *   [mm:ss.xx]<mm:ss.xx>歌词内容
     *
     * @return {Array} [[time,[[time,text], ...]], ...]
     */
    parse(lrc_s) {
        const wordsLrcEn = this.wordsLrcEn ?? true;

        // 如果输入为空，返回空数组
        if (!lrc_s) {return [];}

        // 在没有换行符的情况下，将连续的多个时间标签拆分成多行（在非 ] 和 \n 的字符后遇到 [ 时插入换行）
        // 例如："[01:02]abc[01:03]def" → "[01:02]abc\n[01:03]def"
        lrc_s = lrc_s.replace(/([^\]\n])\[/g, (match, p1) => p1 + '\n[');

        // 按换行符分割成每一行歌词
        const lyric = lrc_s.split('\n');
        const lrc = []; // 用于存储最终解析结果：[[time, text], ...]
        // 遍历每一行
        for (let i = 0; i < lyric.length; i++) {
            // 使用正则匹配当前行中所有 [mm:ss.xx] 格式的时间标签
            const lrcTimes = lyric[i].match(/\[(\d{2}):(\d{2})(\.(\d{2,3}))?]/g);

            // 检测当前行是否为歌词
            if (lrcTimes) {
                // 检测是否为逐字
                if (lyric[i].match(/<(\d{2}):(\d{2})(\.(\d{2,3}))?>/g)) {
                    // 过滤 [mm:ss.xx] 格式的时间标签
                    let lrcLine = lyric[i]
                        .replace(/.*\[(\d{2}):(\d{2})(\.(\d{2,3}))?]/g, '') // 去掉所有 [...] 时间标签（保留后面的文字）
                        .replace(/<(\d{2}):(\d{2})(\.(\d{2,3}))?>$/g, '')           // 去除末尾多余的 <> 标签
                        .replace(/^\s+|\s+$/g, '');                         // 去除开头和结尾的空白字符

                    // 转化为数组
                    lrcLine = lrcLine.replace(/([^>\n])</g, (match, p1) => p1 + '\n<');
                    const lyricWords = lrcLine.split('\n');

                    // 匹配 <mm:ss.xx> 格式的时间标签
                    const lrcTimes2 = lrcLine.match(/<(\d{2}):(\d{2})(\.(\d{2,3}))?>/g);
                    let lrcLineArr = [];
                    // 处理同一行中的多个时间标签
                    for (let j = 0; j < lrcTimes2.length; j++) {
                        if (!lyricWords[j]) {
                            continue;
                        }
                        const lrcText = lyricWords[j]
                            .replace(/<(\d{2}):(\d{2})(\.(\d{2,3}))?>/g, '');
                        // 对每个时间标签进行解析
                        const oneTime = /<(\d{2}):(\d{2})(\.(\d{2,3}))?>/.exec(lrcTimes2[j]);

                        // 分别提取分钟、秒、毫秒部分
                        const min2sec = oneTime[1] * 60;                     // 分钟转为秒
                        const sec2sec = parseInt(oneTime[2]);               // 秒数
                        // 毫秒部分：如果存在，根据位数判断是百分之一秒（2位）还是千分之一秒（3位）
                        const msec2sec = oneTime[4]
                            ? parseInt(oneTime[4]) / ((oneTime[4] + '').length === 2 ? 100 : 1000)
                            : 0;

                        // 计算总时间（单位：秒，带小数）
                        const lrcTime = min2sec + sec2sec + msec2sec;

                        // 将 [时间, 歌词] 加入结果数组
                        lrcLineArr.push([lrcTime, lrcText]);
                    }
                    // 处理英文真逐字
                    if (wordsLrcEn) {
                        const lrcLineArr2 = [];
                        for (let i = 0; i < lrcLineArr.length; i++) {
                            if (lrcLineArr[i][1].length > 1) {
                                if (lrcLineArr[i + 1]) {
                                    const startTime = lrcLineArr[i][0];
                                    const endTime = lrcLineArr[i + 1][0];
                                    const avgTime = (endTime - startTime) / lrcLineArr[i][1].length;
                                    for (let j = 0; j < lrcLineArr[i][1].length; j++) {
                                        // 去除小数
                                        const time = startTime + avgTime * j;
                                        if (lrcLineArr[i][1][j] === " ") {
                                            lrcLineArr2.push([Math.trunc(time * 1000) / 1000, "\u00A0"]);
                                        } else {
                                            lrcLineArr2.push([Math.trunc(time * 1000) / 1000, lrcLineArr[i][1][j]]);
                                        }
                                    }
                                } else {
                                    const avgTime = 0.01;
                                    for (let j = 0; j < lrcLineArr[i][1].length; j++) {
                                        if (lrcLineArr[i][1][j] === " ") {
                                            lrcLineArr2.push([lrcLineArr[i][0] + avgTime * j, "\u00A0"]);
                                        } else {
                                            lrcLineArr2.push([lrcLineArr[i][0] + avgTime * j, lrcLineArr[i][1][j]]);
                                        }
                                    }
                                }
                            } else {
                                lrcLineArr2.push(lrcLineArr[i]);
                            }
                        }
                        lrcLineArr = lrcLineArr2;
                    }
                    lrc.push([lrcLineArr[0][0], lrcLineArr]);
                } else {
                    const lrcText = lyric[i]
                        .replace(/.*\[(\d{2}):(\d{2})(\.(\d{2,3}))?]/g, '') // 去掉所有 [...] 时间标签（保留后面的文字）
                        .replace(/<(\d{2}):(\d{2})(\.(\d{2,3}))?>/g, '')    // 去掉可能存在的 <...> 时间标签（如某些扩展格式）
                        .replace(/^\s+|\s+$/g, '');                         // 去除开头和结尾的空白字符

                    // 对每个时间标签进行解析
                    const oneTime = /\[(\d{2}):(\d{2})(\.(\d{2,3}))?]/.exec(lrcTimes[0]);
                    // 分别提取分钟、秒、毫秒部分
                    const min2sec = oneTime[1] * 60;                     // 分钟转为秒
                    const sec2sec = parseInt(oneTime[2]);               // 秒数
                    // 毫秒部分：如果存在，根据位数判断是百分之一秒（2位）还是千分之一秒（3位）
                    const msec2sec = oneTime[4]
                        ? parseInt(oneTime[4]) / ((oneTime[4] + '').length === 2 ? 100 : 1000)
                        : 0;

                    // 计算总时间（单位：秒，带小数）
                    const lrcTime = min2sec + sec2sec + msec2sec;

                    // 将 [时间, 歌词] 加入结果数组
                    lrc.push([lrcTime, [[lrcTime, lrcText]]]);
                }
            }
        }

        // 过滤掉歌词文本为空的项（避免空行或无效行）
        // lrc = lrc.filter((item) => item[1]);

        // 按时间升序排序（确保歌词按播放顺序排列）
        lrc.sort((a, b) => a[0] - b[0]);

        return lrc;
    }

    /**
     * 移除指定索引的歌词
     * 当歌曲从播放列表移除时调用
     *
     * @param {Number} index - 歌曲索引
     */
    remove(index) {
        this.parsed.splice(index, 1);
    }

    /**
     * 清空所有歌词
     */
    clear() {
        this.parsed = [];
        this.container.innerHTML = '';
    }
}

export default Lrc;
