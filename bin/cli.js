#!/usr/bin/env node

/**
 * 图片合并工具命令行入口
 * 使用ImageMagick处理PNG图片的智能合并
 */

const { Command } = require('commander');
const chalk = require('chalk');
const path = require('path');
const os = require('os');
const ImageMerger = require('../src/ImageMerger');
const I18n = require('../src/i18n');
const packageJson = require('../package.json');

const program = new Command();

/**
 * 预处理命令行参数，处理未指定选项的参数
 * 如果有未指定选项的参数，默认作为工作目录
 */
function preprocessArgs() {
  const args = process.argv.slice(2); // 去掉 node 和脚本路径
  
  // 如果没有参数，直接返回
  if (args.length === 0) {
    return;
  }
  
  // 检查是否有未指定选项的参数（不以 - 开头的参数）
  const nonOptionArgs = [];
  let i = 0;
  
  while (i < args.length) {
    const arg = args[i];
    
    // 如果是选项（以 - 开头）
    if (arg.startsWith('-')) {
      // 跳过选项和它的值
      if (arg === '-d' || arg === '--work-dir' || 
          arg === '-l' || arg === '--lang') {
        i += 2; // 跳过选项和值
      } else {
        i += 1; // 跳过布尔选项
      }
    } else {
      // 不是选项，记录为非选项参数
      nonOptionArgs.push(arg);
      i += 1;
    }
  }
  
  // 如果有非选项参数，将第一个作为工作目录
  if (nonOptionArgs.length > 0) {
    const workDir = nonOptionArgs[0];
    
    // 检查是否已经指定了 -d 或 --work-dir
    const hasWorkDirOption = args.some(arg => arg === '-d' || arg === '--work-dir');
    
    if (!hasWorkDirOption) {
      // 在参数数组中插入 -d 选项
      const insertIndex = args.findIndex(arg => !arg.startsWith('-'));
      if (insertIndex !== -1) {
        args.splice(insertIndex, 1, '-d', workDir);
        // 更新 process.argv
        process.argv = ['node', process.argv[1], ...args];
      }
    }
  }
}

// 预处理参数
preprocessArgs();

/**
 * 配置命令行程序
 */
program
  .name('image-merge')
  .description('Image Merge Tool - Intelligent PNG image merging using ImageMagick')
  .version(packageJson.version)
  .option('-d, --work-dir <path>', 'Work directory path', path.join(os.homedir(), 'Downloads'))
  .option('-v, --verbose', 'Show verbose output')
  .option('-l, --lang <language>', 'Interface language (zh|en)', 'auto')
  .configureHelp({
    helpWidth: 80,
    sortSubcommands: true
  })
  .configureOutput({
    writeOut: (str) => {
      // 检查是否有语言参数
      const args = process.argv;
      const langIndex = args.findIndex(arg => arg === '-l' || arg === '--lang');
      let lang = 'auto';
      if (langIndex !== -1 && langIndex + 1 < args.length) {
        lang = args[langIndex + 1];
      }
      
      const i18n = new I18n(lang);
      
      if (i18n.getCurrentLanguage() === 'zh' && str.includes('Usage:')) {
        // 替换帮助信息为中文
        let chineseHelp = str
          .replace('Usage:', '用法:')
          .replace('Image Merge Tool - Intelligent PNG image merging using ImageMagick', '图片合并工具 - 使用ImageMagick自动处理PNG图片的智能合并')
          .replace('Options:', '选项:')
          .replace('output the version number', '显示版本号')
          .replace('Work directory path', '工作目录路径')
          .replace('Show verbose output', '显示详细输出')
          .replace('Interface language (zh|en)', '界面语言 (zh|en)')
          .replace('display help for command', '显示命令帮助信息');
        process.stdout.write(chineseHelp);
      } else {
        process.stdout.write(str);
      }
    },
    writeErr: (str) => process.stderr.write(str)
  })
  .action(async (options) => {
    try {
      // 初始化国际化
      const i18n = new I18n(options.lang);
      
      // 更新命令描述为当前语言
      program.description(i18n.t('cli.description'));
      
      console.log(chalk.blue.bold(i18n.t('app.title')));
      console.log(chalk.gray(i18n.t('app.separator')));
      
      const workDir = path.resolve(options.workDir);
      console.log(chalk.cyan(i18n.t('app.workdir', workDir)));
      
      const merger = new ImageMerger(workDir, options.verbose, i18n);
      await merger.process();
      
      console.log(chalk.green.bold(i18n.t('app.success')));
    } catch (error) {
      const i18n = new I18n(options.lang);
      console.error(chalk.red.bold(i18n.t('app.error')), error.message);
      if (options.verbose) {
        console.error(chalk.red(error.stack));
      }
      process.exit(1);
    }
  });

/**
 * 解析命令行参数并执行
 */
program.parse();