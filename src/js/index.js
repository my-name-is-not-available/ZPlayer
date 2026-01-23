/**
 * index.js - ZPlayer 入口文件
 *
 * 模块入口，负责：
 * 1. 导入样式文件
 * 2. 导入主播放器类
 * 3. 在控制台输出版本信息
 * 4. 导出 ZPlayer 供外部使用
 */

// 导入播放器样式
import '../css/index.scss';

// 导入主播放器类
import ZPlayer from './player';

/**
 * 在浏览器控制台输出版本信息
 *
 * 使用 console.log 的格式化功能，以漂亮的样式显示版本号和官网链接
 * APLAYER_VERSION 和 GIT_HASH 是构建时注入的全局变量
 */
/* global APLAYER_VERSION GIT_HASH */
console.log(
    `${'\n'} %c ZPlayer v${APLAYER_VERSION} ${GIT_HASH} %c http://aplayer.js.org ${'\n'}`,
    'color: #fadfa3; background: #030307; padding:5px 0;',  // 版本号样式：深色背景，浅色文字
    'background: #fadfa3; padding:5px 0;'                     // 网站链接样式：浅色背景
);

// 导出 ZPlayer 类
export default ZPlayer;
