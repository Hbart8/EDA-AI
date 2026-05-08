(function () {
	const STORAGE_KEYS = {
		apiKey: 'aiPcb.apiKey',
		chatUrl: 'aiPcb.chatUrl',
		chatModel: 'aiPcb.chatModel',
		imageUrl: 'aiPcb.imageUrl',
		imageModel: 'aiPcb.imageModel',
		imageSize: 'aiPcb.imageSize',
		extraImageBody: 'aiPcb.extraImageBody',
		directRequest: 'aiPcb.directRequest',
		prompt: 'aiPcb.prompt',
		targetLayer: 'aiPcb.targetLayer',
		placeX: 'aiPcb.placeX',
		placeY: 'aiPcb.placeY',
		placeWidth: 'aiPcb.placeWidth',
		placeHeight: 'aiPcb.placeHeight',
		lockRatio: 'aiPcb.lockRatio',
		rotation: 'aiPcb.rotation',
		mirror: 'aiPcb.mirror',
		lockPrimitive: 'aiPcb.lockPrimitive',
		tolerance: 'aiPcb.tolerance',
		simplification: 'aiPcb.simplification',
		smoothing: 'aiPcb.smoothing',
		despeckling: 'aiPcb.despeckling',
		whiteBackground: 'aiPcb.whiteBackground',
		invertImage: 'aiPcb.invertImage',
		settingsCollapsed: 'aiPcb.settingsCollapsed',
	};

	const LAYER_IDS = {
		TOP: 1,
		BOTTOM: 2,
		TOP_SILKSCREEN: 3,
		BOTTOM_SILKSCREEN: 4,
		TOP_SOLDER_MASK: 5,
		BOTTOM_SOLDER_MASK: 6,
		DOCUMENT: 13,
		MECHANICAL: 14,
	};

	const ALLOWED_LAYERS = Object.keys(LAYER_IDS);

	const elements = {
		toggleSettings: document.getElementById('toggle-settings'),
		settingsPanel: document.getElementById('settings-panel'),
		apiKey: document.getElementById('api-key'),
		chatUrl: document.getElementById('chat-url'),
		chatModel: document.getElementById('chat-model'),
		imageUrl: document.getElementById('image-url'),
		imageModel: document.getElementById('image-model'),
		imageSize: document.getElementById('image-size'),
		extraImageBody: document.getElementById('extra-image-body'),
		directRequest: document.getElementById('direct-request'),
		directMake: document.getElementById('direct-make'),
		prompt: document.getElementById('prompt'),
		optimizePrompt: document.getElementById('optimize-prompt'),
		generateImage: document.getElementById('generate-image'),
		uploadImage: document.getElementById('upload-image'),
		fileInput: document.getElementById('file-input'),
		targetLayer: document.getElementById('target-layer'),
		placeX: document.getElementById('place-x'),
		placeY: document.getElementById('place-y'),
		placeWidth: document.getElementById('place-width'),
		placeHeight: document.getElementById('place-height'),
		lockRatio: document.getElementById('lock-ratio'),
		rotation: document.getElementById('rotation'),
		mirror: document.getElementById('mirror'),
		lockPrimitive: document.getElementById('lock-primitive'),
		tolerance: document.getElementById('tolerance'),
		simplification: document.getElementById('simplification'),
		smoothing: document.getElementById('smoothing'),
		despeckling: document.getElementById('despeckling'),
		whiteBackground: document.getElementById('white-background'),
		invertImage: document.getElementById('invert-image'),
		previewImage: document.getElementById('preview-image'),
		previewMeta: document.getElementById('preview-meta'),
		emptyPreview: document.getElementById('empty-preview'),
		placeImage: document.getElementById('place-image'),
		clearPreview: document.getElementById('clear-preview'),
		statusLog: document.getElementById('status-log'),
	};

	const state = {
		previewDataUrl: '',
		previewWidthPx: 0,
		previewHeightPx: 0,
		isBusy: false,
	};

	function readConfig(key, fallback) {
		try {
			const value = eda.sys_Storage.getExtensionUserConfig(key);
			return value === undefined || value === null || value === '' ? fallback : value;
		}
		catch (error) {
			console.warn('Read config failed:', key, error);
			return fallback;
		}
	}

	function writeConfig(key, value) {
		try {
			eda.sys_Storage.setExtensionUserConfig(key, String(value));
		}
		catch (error) {
			console.warn('Write config failed:', key, error);
		}
	}

	function parseBoolean(value, fallback) {
		if (value === true || value === 'true') {
			return true;
		}
		if (value === false || value === 'false') {
			return false;
		}
		return fallback;
	}

	function appendLog(message, type) {
		const item = document.createElement('div');
		item.className = `log-item ${type || 'info'}`;
		item.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
		elements.statusLog.prepend(item);
	}

	function setBusy(nextBusy) {
		state.isBusy = nextBusy;
		const targets = [
			elements.toggleSettings,
			elements.directMake,
			elements.optimizePrompt,
			elements.generateImage,
			elements.uploadImage,
			elements.placeImage,
			elements.clearPreview,
		];
		for (const target of targets) {
			target.disabled = nextBusy;
		}
	}

	function updateSettingsCollapsed(collapsed) {
		elements.settingsPanel.dataset.collapsed = collapsed ? 'true' : 'false';
		elements.toggleSettings.textContent = collapsed ? '展开设置' : '收起设置';
		writeConfig(STORAGE_KEYS.settingsCollapsed, collapsed);
	}

	function syncPreviewMeta() {
		if (!state.previewDataUrl) {
			elements.previewMeta.textContent = '还没有图像';
			return;
		}

		elements.previewMeta.textContent = `${state.previewWidthPx} x ${state.previewHeightPx} px`;
	}

	function renderPreview(dataUrl, width, height, sourceLabel) {
		state.previewDataUrl = dataUrl;
		state.previewWidthPx = width;
		state.previewHeightPx = height;
		elements.previewImage.src = dataUrl;
		elements.previewImage.hidden = false;
		elements.emptyPreview.hidden = true;
		syncPreviewMeta();

		if (elements.lockRatio.checked && width > 0 && height > 0) {
			const widthMm = parseFloat(elements.placeWidth.value || '0');
			if (widthMm > 0) {
				const nextHeight = widthMm * (height / width);
				elements.placeHeight.value = nextHeight.toFixed(2);
				writeConfig(STORAGE_KEYS.placeHeight, elements.placeHeight.value);
			}
		}

		appendLog(`预览已更新，来源：${sourceLabel}`, 'success');
	}

	function clearPreview() {
		state.previewDataUrl = '';
		state.previewWidthPx = 0;
		state.previewHeightPx = 0;
		elements.previewImage.removeAttribute('src');
		elements.previewImage.hidden = true;
		elements.emptyPreview.hidden = false;
		syncPreviewMeta();
		appendLog('预览已清空。', 'info');
	}

	function bindAutoSave(element, key, mode) {
		const eventName = element.type === 'checkbox' || element.tagName === 'SELECT' ? 'change' : 'input';
		element.addEventListener(eventName, () => {
			const value = mode === 'checked' ? element.checked : element.value;
			writeConfig(key, value);
		});
	}

	function bindAllAutosave() {
		bindAutoSave(elements.apiKey, STORAGE_KEYS.apiKey);
		bindAutoSave(elements.chatUrl, STORAGE_KEYS.chatUrl);
		bindAutoSave(elements.chatModel, STORAGE_KEYS.chatModel);
		bindAutoSave(elements.imageUrl, STORAGE_KEYS.imageUrl);
		bindAutoSave(elements.imageModel, STORAGE_KEYS.imageModel);
		bindAutoSave(elements.imageSize, STORAGE_KEYS.imageSize);
		bindAutoSave(elements.extraImageBody, STORAGE_KEYS.extraImageBody);
		bindAutoSave(elements.directRequest, STORAGE_KEYS.directRequest);
		bindAutoSave(elements.prompt, STORAGE_KEYS.prompt);
		bindAutoSave(elements.targetLayer, STORAGE_KEYS.targetLayer);
		bindAutoSave(elements.placeX, STORAGE_KEYS.placeX);
		bindAutoSave(elements.placeY, STORAGE_KEYS.placeY);
		bindAutoSave(elements.placeWidth, STORAGE_KEYS.placeWidth);
		bindAutoSave(elements.placeHeight, STORAGE_KEYS.placeHeight);
		bindAutoSave(elements.lockRatio, STORAGE_KEYS.lockRatio, 'checked');
		bindAutoSave(elements.rotation, STORAGE_KEYS.rotation);
		bindAutoSave(elements.mirror, STORAGE_KEYS.mirror, 'checked');
		bindAutoSave(elements.lockPrimitive, STORAGE_KEYS.lockPrimitive, 'checked');
		bindAutoSave(elements.tolerance, STORAGE_KEYS.tolerance);
		bindAutoSave(elements.simplification, STORAGE_KEYS.simplification);
		bindAutoSave(elements.smoothing, STORAGE_KEYS.smoothing);
		bindAutoSave(elements.despeckling, STORAGE_KEYS.despeckling);
		bindAutoSave(elements.whiteBackground, STORAGE_KEYS.whiteBackground, 'checked');
		bindAutoSave(elements.invertImage, STORAGE_KEYS.invertImage, 'checked');
	}

	function loadSettings() {
		elements.apiKey.value = readConfig(STORAGE_KEYS.apiKey, '');
		elements.chatUrl.value = readConfig(STORAGE_KEYS.chatUrl, '');
		elements.chatModel.value = readConfig(STORAGE_KEYS.chatModel, '');
		elements.imageUrl.value = readConfig(STORAGE_KEYS.imageUrl, '');
		elements.imageModel.value = readConfig(STORAGE_KEYS.imageModel, 'gpt-image-1');
		elements.imageSize.value = readConfig(STORAGE_KEYS.imageSize, '1024x1024');
		elements.extraImageBody.value = readConfig(STORAGE_KEYS.extraImageBody, '');
		elements.directRequest.value = readConfig(STORAGE_KEYS.directRequest, '');
		elements.prompt.value = readConfig(STORAGE_KEYS.prompt, '');
		elements.targetLayer.value = readConfig(STORAGE_KEYS.targetLayer, 'TOP_SILKSCREEN');
		elements.placeX.value = readConfig(STORAGE_KEYS.placeX, '0');
		elements.placeY.value = readConfig(STORAGE_KEYS.placeY, '0');
		elements.placeWidth.value = readConfig(STORAGE_KEYS.placeWidth, '20');
		elements.placeHeight.value = readConfig(STORAGE_KEYS.placeHeight, '20');
		elements.lockRatio.checked = parseBoolean(readConfig(STORAGE_KEYS.lockRatio, 'true'), true);
		elements.rotation.value = readConfig(STORAGE_KEYS.rotation, '0');
		elements.mirror.checked = parseBoolean(readConfig(STORAGE_KEYS.mirror, 'false'), false);
		elements.lockPrimitive.checked = parseBoolean(readConfig(STORAGE_KEYS.lockPrimitive, 'false'), false);
		elements.tolerance.value = readConfig(STORAGE_KEYS.tolerance, '0.15');
		elements.simplification.value = readConfig(STORAGE_KEYS.simplification, '0.12');
		elements.smoothing.value = readConfig(STORAGE_KEYS.smoothing, '0');
		elements.despeckling.value = readConfig(STORAGE_KEYS.despeckling, '0');
		elements.whiteBackground.checked = parseBoolean(readConfig(STORAGE_KEYS.whiteBackground, 'true'), true);
		elements.invertImage.checked = parseBoolean(readConfig(STORAGE_KEYS.invertImage, 'false'), false);
		updateSettingsCollapsed(parseBoolean(readConfig(STORAGE_KEYS.settingsCollapsed, 'false'), false));
	}

	function parseJsonOrThrow(source, label) {
		if (!source.trim()) {
			return {};
		}

		try {
			return JSON.parse(source);
		}
		catch (error) {
			throw new Error(`${label} 不是合法 JSON：${error.message || error}`);
		}
	}

	function getAuthHeaders() {
		const apiKey = elements.apiKey.value.trim();
		if (!apiKey) {
			throw new Error('请先填写 API Key。');
		}

		return {
			'Content-Type': 'application/json',
			Authorization: `Bearer ${apiKey}`,
		};
	}

	async function ensureOkResponse(response) {
		if (response.ok) {
			return;
		}

		const bodyText = await response.text();
		let reason = bodyText || `HTTP ${response.status}`;
		try {
			const bodyJson = JSON.parse(bodyText);
			reason = bodyJson.error?.message || bodyJson.message || reason;
		}
		catch (error) {
			console.warn('Response is not JSON:', error);
		}

		throw new Error(`请求失败：HTTP ${response.status} ${reason}`);
	}

	function extractBase64Image(payload) {
		const nodes = [
			payload?.data?.[0],
			payload?.images?.[0],
			payload?.output?.[0],
			payload?.result?.data?.[0],
		].filter(Boolean);

		for (const node of nodes) {
			if (node.b64_json) {
				return `data:image/png;base64,${node.b64_json}`;
			}
			if (node.base64) {
				return `data:image/png;base64,${node.base64}`;
			}
			if (node.image_base64) {
				return `data:image/png;base64,${node.image_base64}`;
			}
			if (node.url) {
				return node.url;
			}
		}

		if (typeof payload?.data === 'string' && payload.data.startsWith('data:image/')) {
			return payload.data;
		}

		throw new Error('无法从响应中解析图像。请检查你的文生图接口返回格式。');
	}

	async function dataUrlFromRemoteUrl(url) {
		const response = await eda.sys_ClientUrl.request(url, 'GET', undefined, {});
		await ensureOkResponse(response);
		const blob = await response.blob();
		return await blobToDataUrl(blob);
	}

	function blobToDataUrl(blob) {
		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => resolve(reader.result);
			reader.onerror = () => reject(new Error('读取图片失败。'));
			reader.readAsDataURL(blob);
		});
	}

	function dataUrlToBlob(dataUrl) {
		const [header, base64] = dataUrl.split(',');
		const mimeMatch = header.match(/data:(.*?);base64/);
		const mime = mimeMatch ? mimeMatch[1] : 'image/png';
		const binary = atob(base64);
		const bytes = new Uint8Array(binary.length);
		for (let index = 0; index < binary.length; index += 1) {
			bytes[index] = binary.charCodeAt(index);
		}
		return new Blob([bytes], { type: mime });
	}

	function loadImageMetaFromDataUrl(dataUrl) {
		return new Promise((resolve, reject) => {
			const image = new Image();
			image.onload = () => resolve({ width: image.width, height: image.height });
			image.onerror = () => reject(new Error('预览图像加载失败。'));
			image.src = dataUrl;
		});
	}

	function normalizeLayer(layerKey, fallback) {
		if (typeof layerKey === 'string' && ALLOWED_LAYERS.includes(layerKey)) {
			return layerKey;
		}

		return fallback || 'TOP_SILKSCREEN';
	}

	function getLayerEnumValue() {
		const layerKey = normalizeLayer(elements.targetLayer.value, 'TOP_SILKSCREEN');
		const runtimeLayerValue = eda.EPCB_LayerId?.[layerKey];
		const fallbackLayerValue = LAYER_IDS[layerKey];
		const layerValue = runtimeLayerValue ?? fallbackLayerValue;
		if (layerValue === undefined) {
			throw new Error(`无法识别图层 ${layerKey}`);
		}
		return layerValue;
	}

	function mmToPcbCoord(mmValue) {
		const mm = Number(mmValue);
		if (!Number.isFinite(mm)) {
			throw new Error('坐标或尺寸必须是数字。');
		}
		return eda.sys_Unit.mmToMil(mm, 4);
	}

	function setControlValue(element, key, value, mode) {
		if (value === undefined || value === null || value === '') {
			return;
		}

		if (mode === 'checked') {
			element.checked = Boolean(value);
			writeConfig(key, element.checked);
			return;
		}

		element.value = String(value);
		writeConfig(key, element.value);
	}

	function stripCodeFences(text) {
		return text.trim().replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();
	}

	function parseModelJson(text) {
		const cleaned = stripCodeFences(text);
		try {
			return JSON.parse(cleaned);
		}
		catch (error) {
			const start = cleaned.indexOf('{');
			const end = cleaned.lastIndexOf('}');
			if (start >= 0 && end > start) {
				return JSON.parse(cleaned.slice(start, end + 1));
			}
			throw new Error(`AI 返回的 JSON 无法解析：${error.message || error}`);
		}
	}

	function getCurrentDefaults() {
		return {
			targetLayer: normalizeLayer(elements.targetLayer.value, 'TOP_SILKSCREEN'),
			xMm: Number(elements.placeX.value || '0'),
			yMm: Number(elements.placeY.value || '0'),
			widthMm: Number(elements.placeWidth.value || '20'),
			heightMm: Number(elements.placeHeight.value || '20'),
			lockRatio: elements.lockRatio.checked,
			rotation: Number(elements.rotation.value || '0'),
			mirror: elements.mirror.checked,
			lockPrimitive: elements.lockPrimitive.checked,
			tolerance: Number(elements.tolerance.value || '0.15'),
			simplification: Number(elements.simplification.value || '0.12'),
			smoothing: Number(elements.smoothing.value || '0'),
			despeckling: Number(elements.despeckling.value || '0'),
			whiteBackground: elements.whiteBackground.checked,
			invertImage: elements.invertImage.checked,
		};
	}

	async function requestChatCompletion(messages, temperature) {
		const chatUrl = elements.chatUrl.value.trim();
		const chatModel = elements.chatModel.value.trim();

		if (!chatUrl || !chatModel) {
			throw new Error('请先填写聊天模型 API URL 和模型名称。');
		}

		const response = await eda.sys_ClientUrl.request(
			chatUrl,
			'POST',
			JSON.stringify({
				model: chatModel,
				temperature: temperature ?? 0.3,
				messages,
			}),
			{ headers: getAuthHeaders() },
		);

		await ensureOkResponse(response);
		const payload = await response.json();
		const content = payload?.choices?.[0]?.message?.content;
		if (!content) {
			throw new Error('聊天模型没有返回可用内容。');
		}

		return typeof content === 'string' ? content : JSON.stringify(content);
	}

	async function optimizePrompt() {
		const userPrompt = elements.prompt.value.trim();
		if (!userPrompt) {
			throw new Error('请先输入图像提示词。');
		}

		appendLog('正在优化提示词...', 'info');
		const optimized = await requestChatCompletion(
			[
				{
					role: 'system',
					content:
						'你是 PCB 图案提示词助手。请把用户想法改写成适合单色 PCB 丝印或铜层的图像提示词。输出只要最终提示词，不要解释。要求：黑白高对比度、线条清晰、背景纯白、尽量避免大面积纯黑。',
				},
				{
					role: 'user',
					content: userPrompt,
				},
			],
			0.3,
		);

		elements.prompt.value = optimized.trim();
		writeConfig(STORAGE_KEYS.prompt, elements.prompt.value);
		appendLog('提示词优化完成。', 'success');
	}

	async function generateImageFromPrompt(prompt, sourceLabel) {
		const imageUrl = elements.imageUrl.value.trim();
		const imageModel = elements.imageModel.value.trim();

		if (!imageUrl || !imageModel) {
			throw new Error('请先填写文生图 API URL 和模型名称。');
		}
		if (!prompt) {
			throw new Error('请先输入提示词。');
		}

		const extraBody = parseJsonOrThrow(elements.extraImageBody.value, '额外请求 JSON');
		const requestBody = Object.assign(
			{
				model: imageModel,
				prompt,
				size: elements.imageSize.value,
				response_format: 'b64_json',
			},
			extraBody,
		);

		appendLog('正在请求文生图接口...', 'info');
		const response = await eda.sys_ClientUrl.request(
			imageUrl,
			'POST',
			JSON.stringify(requestBody),
			{ headers: getAuthHeaders() },
		);

		await ensureOkResponse(response);
		const payload = await response.json();
		const rawImage = extractBase64Image(payload);
		const finalDataUrl = rawImage.startsWith('data:image/') ? rawImage : await dataUrlFromRemoteUrl(rawImage);
		const meta = await loadImageMetaFromDataUrl(finalDataUrl);
		renderPreview(finalDataUrl, meta.width, meta.height, sourceLabel);
		return meta;
	}

	async function generateImage() {
		const prompt = elements.prompt.value.trim();
		await generateImageFromPrompt(prompt, '手动生成');
	}

	async function handleLocalUpload(file) {
		const dataUrl = await blobToDataUrl(file);
		const meta = await loadImageMetaFromDataUrl(dataUrl);
		renderPreview(dataUrl, meta.width, meta.height, '本地导入');
	}

	async function placeImageOnPcb() {
		if (!state.previewDataUrl) {
			throw new Error('请先生成或导入图像。');
		}
		if (!eda?.pcb_MathPolygon || !eda?.pcb_PrimitiveImage) {
			throw new Error('当前环境没有可用的 PCB API。请在嘉立创 EDA 专业版 PCB 编辑器里使用。');
		}

		const layer = getLayerEnumValue();
		const x = mmToPcbCoord(elements.placeX.value);
		const y = mmToPcbCoord(elements.placeY.value);
		const width = mmToPcbCoord(elements.placeWidth.value);
		const height = mmToPcbCoord(elements.placeHeight.value);
		const rotation = Number(elements.rotation.value || '0');
		if (!Number.isFinite(rotation)) {
			throw new Error('旋转角度必须是数字。');
		}

		const blob = dataUrlToBlob(state.previewDataUrl);
		const complexPolygon = await eda.pcb_MathPolygon.convertImageToComplexPolygon(
			blob,
			state.previewWidthPx,
			state.previewHeightPx,
			Number(elements.tolerance.value || '0.15'),
			Number(elements.simplification.value || '0.12'),
			Number(elements.smoothing.value || '0'),
			Number(elements.despeckling.value || '0'),
			elements.whiteBackground.checked,
			elements.invertImage.checked,
		);

		if (!complexPolygon) {
			throw new Error('位图转多边形失败。可以尝试更高对比度的图，或者降低复杂度。');
		}

		appendLog('正在转换并放置到 PCB...', 'info');
		await eda.pcb_Layer.selectLayer(layer);
		const primitive = await eda.pcb_PrimitiveImage.create(
			x,
			y,
			complexPolygon,
			layer,
			width,
			height,
			rotation,
			elements.mirror.checked,
			elements.lockPrimitive.checked,
		);

		if (!primitive) {
			throw new Error('PCB 图像图元创建失败。');
		}

		try {
			await eda.pcb_Document.navigateToCoordinates(x, y);
		}
		catch (error) {
			console.warn('navigateToCoordinates failed:', error);
		}

		appendLog('图像已成功放置到当前 PCB。', 'success');
		return primitive;
	}

	function syncHeightFromWidth() {
		if (!elements.lockRatio.checked || !state.previewWidthPx || !state.previewHeightPx) {
			return;
		}

		const widthMm = Number(elements.placeWidth.value || '0');
		if (!Number.isFinite(widthMm) || widthMm <= 0) {
			return;
		}

		const nextHeight = widthMm * (state.previewHeightPx / state.previewWidthPx);
		elements.placeHeight.value = nextHeight.toFixed(2);
		writeConfig(STORAGE_KEYS.placeHeight, elements.placeHeight.value);
	}

	function applyDirectPlan(plan) {
		const fallback = getCurrentDefaults();
		const layer = normalizeLayer(plan.targetLayer, fallback.targetLayer);
		setControlValue(elements.targetLayer, STORAGE_KEYS.targetLayer, layer);
		setControlValue(elements.placeX, STORAGE_KEYS.placeX, Number.isFinite(plan.xMm) ? plan.xMm : fallback.xMm);
		setControlValue(elements.placeY, STORAGE_KEYS.placeY, Number.isFinite(plan.yMm) ? plan.yMm : fallback.yMm);
		setControlValue(elements.placeWidth, STORAGE_KEYS.placeWidth, Number.isFinite(plan.widthMm) ? plan.widthMm : fallback.widthMm);
		setControlValue(elements.lockRatio, STORAGE_KEYS.lockRatio, plan.lockRatio ?? fallback.lockRatio, 'checked');
		setControlValue(elements.placeHeight, STORAGE_KEYS.placeHeight, Number.isFinite(plan.heightMm) ? plan.heightMm : fallback.heightMm);
		setControlValue(elements.rotation, STORAGE_KEYS.rotation, Number.isFinite(plan.rotation) ? plan.rotation : fallback.rotation);
		setControlValue(elements.mirror, STORAGE_KEYS.mirror, plan.mirror ?? fallback.mirror, 'checked');
		setControlValue(elements.lockPrimitive, STORAGE_KEYS.lockPrimitive, plan.lockPrimitive ?? fallback.lockPrimitive, 'checked');
		setControlValue(elements.tolerance, STORAGE_KEYS.tolerance, Number.isFinite(plan.tolerance) ? plan.tolerance : fallback.tolerance);
		setControlValue(elements.simplification, STORAGE_KEYS.simplification, Number.isFinite(plan.simplification) ? plan.simplification : fallback.simplification);
		setControlValue(elements.smoothing, STORAGE_KEYS.smoothing, Number.isFinite(plan.smoothing) ? plan.smoothing : fallback.smoothing);
		setControlValue(elements.despeckling, STORAGE_KEYS.despeckling, Number.isFinite(plan.despeckling) ? plan.despeckling : fallback.despeckling);
		setControlValue(elements.whiteBackground, STORAGE_KEYS.whiteBackground, plan.whiteBackground ?? fallback.whiteBackground, 'checked');
		setControlValue(elements.invertImage, STORAGE_KEYS.invertImage, plan.invertImage ?? fallback.invertImage, 'checked');

		if (plan.imagePrompt) {
			setControlValue(elements.prompt, STORAGE_KEYS.prompt, plan.imagePrompt);
		}
	}

	async function directMake() {
		const rawRequest = elements.directRequest.value.trim() || elements.prompt.value.trim();
		if (!rawRequest) {
			throw new Error('请先输入自然语言需求。');
		}

		appendLog('正在让 AI 解析需求...', 'info');

		let plan;
		if (elements.chatUrl.value.trim() && elements.chatModel.value.trim()) {
			const defaults = getCurrentDefaults();
			const planText = await requestChatCompletion(
				[
					{
						role: 'system',
						content:
							'你是嘉立创 EDA 画 PCB 助手。你的任务是把用户关于 PCB 图案的自然语言需求转成严格 JSON。只能返回 JSON 对象，不要 markdown，不要解释。JSON schema: {"imagePrompt":string,"targetLayer":"TOP"|"BOTTOM"|"TOP_SILKSCREEN"|"BOTTOM_SILKSCREEN"|"TOP_SOLDER_MASK"|"BOTTOM_SOLDER_MASK"|"DOCUMENT"|"MECHANICAL","xMm":number,"yMm":number,"widthMm":number,"heightMm":number,"lockRatio":boolean,"rotation":number,"mirror":boolean,"lockPrimitive":boolean,"tolerance":number,"simplification":number,"smoothing":number,"despeckling":number,"whiteBackground":boolean,"invertImage":boolean,"summary":string}. 如果用户没有明确说明某个字段，就尽量沿用默认值。imagePrompt 要改写成适合单色 PCB 图案生成的图像提示词：黑白高对比度、背景纯白、线条清晰、避免大面积纯黑。',
					},
					{
						role: 'user',
						content: JSON.stringify({
							request: rawRequest,
							defaults,
							allowedLayers: ALLOWED_LAYERS,
						}),
					},
				],
				0.2,
			);

			plan = parseModelJson(planText);
		}
		else {
			const fallback = getCurrentDefaults();
			plan = {
				imagePrompt: rawRequest,
				targetLayer: fallback.targetLayer,
				xMm: fallback.xMm,
				yMm: fallback.yMm,
				widthMm: fallback.widthMm,
				heightMm: fallback.heightMm,
				lockRatio: fallback.lockRatio,
				rotation: fallback.rotation,
				mirror: fallback.mirror,
				lockPrimitive: fallback.lockPrimitive,
				tolerance: fallback.tolerance,
				simplification: fallback.simplification,
				smoothing: fallback.smoothing,
				despeckling: fallback.despeckling,
				whiteBackground: fallback.whiteBackground,
				invertImage: fallback.invertImage,
				summary: '未配置聊天模型，已直接把自然语言需求当作文生图提示词，并沿用当前放置参数。',
			};
		}

		applyDirectPlan(plan);
		appendLog(plan.summary || '需求解析完成。', 'success');
		appendLog(`将放置到 ${elements.targetLayer.value}，位置 (${elements.placeX.value}, ${elements.placeY.value}) mm，尺寸 ${elements.placeWidth.value} x ${elements.placeHeight.value} mm。`, 'info');
		await generateImageFromPrompt(elements.prompt.value.trim(), 'AI 直接制作');
		if (!elements.lockRatio.checked && Number.isFinite(plan.heightMm)) {
			setControlValue(elements.placeHeight, STORAGE_KEYS.placeHeight, plan.heightMm);
		}
		await placeImageOnPcb();
	}

	async function runTask(taskFn) {
		if (state.isBusy) {
			return;
		}

		setBusy(true);
		try {
			await taskFn();
		}
		catch (error) {
			const message = error?.message || String(error);
			appendLog(message, 'error');
			console.error(error);
		}
		finally {
			setBusy(false);
		}
	}

	function wireEvents() {
		elements.toggleSettings.addEventListener('click', () => {
			const collapsed = elements.settingsPanel.dataset.collapsed !== 'true';
			updateSettingsCollapsed(collapsed);
		});

		elements.directMake.addEventListener('click', () => runTask(directMake));
		elements.optimizePrompt.addEventListener('click', () => runTask(optimizePrompt));
		elements.generateImage.addEventListener('click', () => runTask(generateImage));
		elements.uploadImage.addEventListener('click', () => {
			elements.fileInput.click();
		});
		elements.fileInput.addEventListener('change', () => {
			const file = elements.fileInput.files?.[0];
			if (!file) {
				return;
			}
			runTask(() => handleLocalUpload(file));
			elements.fileInput.value = '';
		});
		elements.placeImage.addEventListener('click', () => runTask(placeImageOnPcb));
		elements.clearPreview.addEventListener('click', clearPreview);
		elements.placeWidth.addEventListener('input', syncHeightFromWidth);
		elements.lockRatio.addEventListener('change', syncHeightFromWidth);
	}

	function boot() {
		loadSettings();
		bindAllAutosave();
		wireEvents();
		syncPreviewMeta();
		appendLog('Studio 已就绪。你可以直接写需求，然后点“AI 直接制作”。', 'info');
		appendLog('如果你要自动插入图案，请在 PCB 编辑器中打开这个面板。', 'info');
	}

	boot();
})();
