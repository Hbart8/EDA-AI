import * as extensionConfig from '../extension.json';

export function activate(status?: 'onStartupFinished', arg?: string): void {}

export function openStudio(): void {
	eda.sys_IFrame.openIFrame('/iframe/index.html', 520, 760);
}

export function about(): void {
	eda.sys_Dialog.showInformationMessage(
		`AI 画PCB Studio v${extensionConfig.version}\n\n通过大模型 API 生成或导入图像，再转换为嘉立创 EDA PCB 图像图元。`,
		'About',
	);
}
