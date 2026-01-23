/**
 * Icons 模块 - 图标资源集合
 *
 * 导入所有 SVG 图标并统一导出，用于播放器的各种按钮和状态指示
 * 所有图标文件位于 ../assets/ 目录下
 */

// 导入各类 SVG 图标
import play from '../assets/play.svg';           // 播放图标
import pause from '../assets/pause.svg';         // 暂停图标
import volumeUp from '../assets/volume-up.svg';         // 高音量图标
import volumeDown from '../assets/volume-down.svg';     // 低音量图标
import volumeOff from '../assets/volume-off.svg';       // 静音图标
import orderRandom from '../assets/order-random.svg';   // 随机播放图标
import orderList from '../assets/order-list.svg';       // 列表顺序播放图标
import menu from '../assets/menu.svg';           // 菜单图标（打开播放列表）
import loopAll from '../assets/loop-all.svg';           // 列表循环图标
import loopOne from '../assets/loop-one.svg';           // 单曲循环图标
import loopNone from '../assets/loop-none.svg';         // 不循环图标
import loading from '../assets/loading.svg';           // 加载中动画图标
import right from '../assets/right.svg';           // 右箭头图标（折叠菜单）
import skip from '../assets/skip.svg';           // 跳过图标（上一首/下一首）
import lrc from '../assets/lrc.svg';           // 歌词图标

/**
 * 图标对象集合
 *
 * @example
 * // 获取播放图标
 * Icons.play
 *
 * // 设置按钮图标
 * button.innerHTML = Icons.pause;
 */
const Icons = {
    play: play,                 // 播放图标
    pause: pause,               // 暂停图标
    volumeUp: volumeUp,         // 高音量图标
    volumeDown: volumeDown,     // 低音量图标
    volumeOff: volumeOff,       // 静音图标
    orderRandom: orderRandom,   // 随机播放图标
    orderList: orderList,       // 列表顺序播放图标
    menu: menu,                 // 菜单图标
    loopAll: loopAll,           // 列表循环图标
    loopOne: loopOne,           // 单曲循环图标
    loopNone: loopNone,         // 不循环图标
    loading: loading,           // 加载中图标
    right: right,               // 右箭头图标
    skip: skip,                 // 跳过图标
    lrc: lrc,                   // 歌词图标
};

export default Icons;
