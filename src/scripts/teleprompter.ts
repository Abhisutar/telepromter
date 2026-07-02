const STORAGE_KEY_SCRIPT = 'teleprompter_script';
const STORAGE_KEY_SETTINGS = 'teleprompter_settings';

interface Settings {
	speed: number; // pixels per second
	fontSize: number; // in pixels
	lineWidth: number; // in pixels
	theme: 'black-white' | 'white-black' | 'yellow-black' | 'custom';
	customFg?: string;
	customBg?: string;
	mirrorH?: boolean;
	mirrorV?: boolean;
	wpm?: number;
	wordsPerLine?: number;
}

const defaultSettings: Settings = {
	speed: 60,
	fontSize: 32,
	lineWidth: 600,
	theme: 'black-white',
	wpm: 150,
	wordsPerLine: 10,
};

const themeMap = {
	'black-white': { fg: '#000000', bg: '#ffffff' },
	'white-black': { fg: '#ffffff', bg: '#000000' },
	'yellow-black': { fg: '#ffff00', bg: '#000000' },
};

export class TelePrompter {
	private scriptEditor: HTMLTextAreaElement | null = null;
	private scriptEditorMobile: HTMLTextAreaElement | null = null;
	private scrollContainer: HTMLElement | null = null;
	private textContent: HTMLElement | null = null;
	private playBtn: HTMLElement | null = null;
	private pauseBtn: HTMLElement | null = null;
	private restartBtn: HTMLElement | null = null;
	private playBtnMobile: HTMLElement | null = null;
	private pauseBtnMobile: HTMLElement | null = null;
	private restartBtnMobile: HTMLElement | null = null;
	private speedSlider: HTMLInputElement | null = null;
	private speedSliderMobile: HTMLInputElement | null = null;
	private fontSizeSlider: HTMLInputElement | null = null;
	private wordsPerLineSlider: HTMLInputElement | null = null;
	private wordsPerLineSliderMobile: HTMLInputElement | null = null;
	private wordsDisplayEl: HTMLElement | null = null;
	private fullscreenBtn: HTMLElement | null = null;
	private fullscreenBtnMobile: HTMLElement | null = null;
	private themeSelect: HTMLSelectElement | null = null;
	private mirrorHBtn: HTMLElement | null = null;
	private mirrorHBtnMobile: HTMLElement | null = null;
	private mirrorVBtn: HTMLElement | null = null;
	private countdownEl: HTMLElement | null = null;
	private durationEl: HTMLElement | null = null;
	private durationMobileEl: HTMLElement | null = null;
	private speedDisplayEl: HTMLElement | null = null;
	private speedValueEl: HTMLElement | null = null;
	private fontValueEl: HTMLElement | null = null;

	private settings: Settings = { ...defaultSettings };
	private isPlaying = false;
	private scrollPos = 0;
	private animationId: number | null = null;
	private lastTime = 0;
	private countdown = 0;

	constructor() {
		this.cacheElements();
		this.loadSettings();
		this.setupEventListeners();
		this.applyTheme();
		this.loadScript();
	}

	private cacheElements() {
		this.scriptEditor = document.querySelector('#script-input') as HTMLTextAreaElement;
		this.scriptEditorMobile = document.querySelector('#script-input-mobile') as HTMLTextAreaElement;
		this.scrollContainer = document.querySelector('#scroll-container');
		this.textContent = document.querySelector('#text-content');
		this.playBtn = document.querySelector('#play-btn');
		this.pauseBtn = document.querySelector('#pause-btn');
		this.restartBtn = document.querySelector('#restart-btn');
		this.playBtnMobile = document.querySelector('#play-btn-mobile');
		this.pauseBtnMobile = document.querySelector('#pause-btn-mobile');
		this.restartBtnMobile = document.querySelector('#restart-btn-mobile');
		this.speedSlider = document.querySelector('#speed-slider') as HTMLInputElement;
		this.speedSliderMobile = document.querySelector('#speed-slider-mobile') as HTMLInputElement;
		this.fontSizeSlider = document.querySelector('#font-size-slider') as HTMLInputElement;
		this.wordsPerLineSlider = document.querySelector('#words-per-line-slider') as HTMLInputElement;
		this.wordsPerLineSliderMobile = document.querySelector('#words-per-line-slider-mobile') as HTMLInputElement;
		this.wordsDisplayEl = document.querySelector('#words-display');
		this.fullscreenBtn = document.querySelector('#fullscreen-btn');
		this.fullscreenBtnMobile = document.querySelector('#fullscreen-btn-mobile');
		this.themeSelect = document.querySelector('#theme-select') as HTMLSelectElement;
		this.mirrorHBtn = document.querySelector('#mirror-h-btn');
		this.mirrorHBtnMobile = document.querySelector('#mirror-h-btn-mobile');
		this.mirrorVBtn = document.querySelector('#mirror-v-btn');
		this.countdownEl = document.querySelector('#countdown');
		this.durationEl = document.querySelector('#duration');
		this.durationMobileEl = document.querySelector('#duration-mobile');
		this.speedDisplayEl = document.querySelector('#speed-display');
		this.speedValueEl = document.querySelector('#speed-value');
		this.fontValueEl = document.querySelector('#font-value');
	}

	private setupEventListeners() {
		this.scriptEditor?.addEventListener('input', (e) => this.onScriptChange(e));
		this.scriptEditorMobile?.addEventListener('input', (e) => this.onScriptChange(e));
		this.playBtn?.addEventListener('click', () => this.play());
		this.playBtnMobile?.addEventListener('click', () => this.play());
		this.pauseBtn?.addEventListener('click', () => this.pause());
		this.pauseBtnMobile?.addEventListener('click', () => this.pause());
		this.restartBtn?.addEventListener('click', () => this.restart());
		this.restartBtnMobile?.addEventListener('click', () => this.restart());
		this.speedSlider?.addEventListener('input', (e) => this.onSpeedChange(e));
		this.speedSliderMobile?.addEventListener('input', (e) => this.onSpeedChange(e));
		this.fontSizeSlider?.addEventListener('input', (e) => this.onFontSizeChange(e));
		this.wordsPerLineSlider?.addEventListener('input', (e) => this.onWordsPerLineChange(e));
		this.wordsPerLineSliderMobile?.addEventListener('input', (e) => this.onWordsPerLineChange(e));
		this.fullscreenBtn?.addEventListener('click', () => this.toggleFullscreen());
		this.fullscreenBtnMobile?.addEventListener('click', () => this.toggleFullscreen());
		this.themeSelect?.addEventListener('change', (e) => this.onThemeChange(e));
		this.mirrorHBtn?.addEventListener('click', () => this.toggleMirrorH());
		this.mirrorHBtnMobile?.addEventListener('click', () => this.toggleMirrorH());
		this.mirrorVBtn?.addEventListener('click', () => this.toggleMirrorV());
		document.addEventListener('keydown', (e) => this.onKeyDown(e));
	}

	private onScriptChange(e: Event) {
		const text = (e.target as HTMLTextAreaElement).value;
		localStorage.setItem(STORAGE_KEY_SCRIPT, text);
		// Sync both editors
		if (this.scriptEditor) this.scriptEditor.value = text;
		if (this.scriptEditorMobile) this.scriptEditorMobile.value = text;
		if (this.textContent) {
			this.textContent.textContent = this.formatTextByWordsPerLine(text);
		}
		this.updateDuration();
	}

	private formatTextByWordsPerLine(text: string): string {
		const wordsPerLine = this.settings.wordsPerLine || 10;
		const words = text.trim().split(/\s+/);
		const lines: string[] = [];

		for (let i = 0; i < words.length; i += wordsPerLine) {
			lines.push(words.slice(i, i + wordsPerLine).join(' '));
		}

		return lines.join('\n');
	}

	private onSpeedChange(e: Event) {
		const value = parseFloat((e.target as HTMLInputElement).value);
		this.settings.speed = value;
		this.saveSettings();
		// Sync both speed sliders
		if (this.speedSlider) this.speedSlider.value = String(value);
		if (this.speedSliderMobile) this.speedSliderMobile.value = String(value);
		// Update speed display
		if (this.speedValueEl) this.speedValueEl.textContent = `${value} px/s`;
		if (this.speedSlider?.nextElementSibling) {
			(this.speedSlider.nextElementSibling as HTMLElement).textContent = `${value} px/s`;
		}
		if (this.speedDisplayEl) {
			this.speedDisplayEl.textContent = `${value} px/s`;
		}
	}

	private onFontSizeChange(e: Event) {
		const value = parseFloat((e.target as HTMLInputElement).value);
		this.settings.fontSize = value;
		this.saveSettings();
		if (this.textContent) {
			this.textContent.style.fontSize = `${value}px`;
		}
		if (this.fontValueEl) this.fontValueEl.textContent = `${value}px`;
		if (this.fontSizeSlider?.nextElementSibling) {
			(this.fontSizeSlider.nextElementSibling as HTMLElement).textContent = `${value}px`;
		}
	}

	private onWordsPerLineChange(e: Event) {
		const value = parseFloat((e.target as HTMLInputElement).value);
		this.settings.wordsPerLine = value;
		this.saveSettings();
		// Sync both sliders
		if (this.wordsPerLineSlider) this.wordsPerLineSlider.value = String(value);
		if (this.wordsPerLineSliderMobile) this.wordsPerLineSliderMobile.value = String(value);
		// Update display
		if (this.wordsDisplayEl) {
			this.wordsDisplayEl.textContent = String(value);
		}
		// Reformat text
		const editor = this.scriptEditor || this.scriptEditorMobile;
		if (editor && this.textContent) {
			this.textContent.textContent = this.formatTextByWordsPerLine(editor.value);
		}
	}

	private onThemeChange(e: Event) {
		const theme = (e.target as HTMLSelectElement).value as Settings['theme'];
		this.settings.theme = theme;
		this.saveSettings();
		this.applyTheme();
	}

	private toggleMirrorH() {
		this.settings.mirrorH = !this.settings.mirrorH;
		this.saveSettings();
		this.applyTransform();
		this.mirrorHBtn?.classList.toggle('active');
	}

	private toggleMirrorV() {
		this.settings.mirrorV = !this.settings.mirrorV;
		this.saveSettings();
		this.applyTransform();
		this.mirrorVBtn?.classList.toggle('active');
	}

	private applyTheme() {
		const theme = themeMap[this.settings.theme] || { fg: '#000', bg: '#fff' };
		if (this.scrollContainer) {
			this.scrollContainer.style.backgroundColor = theme.bg;
			this.scrollContainer.style.color = theme.fg;
		}
	}

	private applyTransform() {
		let transform = '';
		if (this.settings.mirrorH) transform += ' scaleX(-1)';
		if (this.settings.mirrorV) transform += ' scaleY(-1)';
		if (this.textContent) {
			this.textContent.style.transform = transform.trim() || 'none';
		}
	}

	private play() {
		if (this.isPlaying) return;
		this.isPlaying = true;
		this.countdown = 3;
		this.playBtn?.classList.add('hidden');
		this.playBtnMobile?.classList.add('hidden');
		this.pauseBtn?.classList.remove('hidden');
		this.pauseBtnMobile?.classList.remove('hidden');
		this.startCountdown();
	}

	private pause() {
		this.isPlaying = false;
		this.pauseBtn?.classList.add('hidden');
		this.pauseBtnMobile?.classList.add('hidden');
		this.playBtn?.classList.remove('hidden');
		this.playBtnMobile?.classList.remove('hidden');
		if (this.animationId !== null) {
			cancelAnimationFrame(this.animationId);
			this.animationId = null;
		}
	}

	private restart() {
		this.pause();
		this.scrollPos = 0;
		if (this.scrollContainer) {
			this.scrollContainer.scrollTop = 0;
		}
		if (this.countdownEl) {
			this.countdownEl.textContent = '';
		}
	}

	private startCountdown() {
		if (this.countdownEl) {
			this.countdownEl.textContent = this.countdown > 0 ? String(this.countdown) : 'Go!';
		}
		this.countdown--;
		if (this.countdown >= -1) {
			setTimeout(() => this.startCountdown(), 1000);
		} else {
			if (this.countdownEl) {
				this.countdownEl.textContent = '';
			}
			this.lastTime = performance.now();
			this.animate();
		}
	}

	private animate = () => {
		if (!this.isPlaying) return;
		const now = performance.now();
		const dt = (now - this.lastTime) / 1000;
		this.lastTime = now;
		const distance = this.settings.speed * dt;
		this.scrollPos += distance;
		if (this.scrollContainer) {
			this.scrollContainer.scrollTop = this.scrollPos;
			const maxScroll = this.scrollContainer.scrollHeight - this.scrollContainer.clientHeight;
			if (this.scrollPos >= maxScroll) {
				this.pause();
				return;
			}
		}
		this.animationId = requestAnimationFrame(this.animate);
	};

	private updateDuration() {
		const editor = this.scriptEditor || this.scriptEditorMobile;
		if (!editor) return;
		const wordCount = editor.value.trim().split(/\s+/).length;
		const minutes = Math.round(wordCount / (this.settings.wpm || 150));
		if (this.durationEl) this.durationEl.textContent = `~${minutes}m`;
		if (this.durationMobileEl) this.durationMobileEl.textContent = `~${minutes}m`;
	}

	private onKeyDown(e: KeyboardEvent) {
		if (e.code === 'Space') {
			e.preventDefault();
			if (this.isPlaying) this.pause();
			else this.play();
		} else if (e.code === 'ArrowUp' && this.speedSlider) {
			this.settings.speed = Math.min(200, this.settings.speed + 5);
			this.speedSlider.value = String(this.settings.speed);
			this.onSpeedChange({ target: this.speedSlider } as any);
		} else if (e.code === 'ArrowDown' && this.speedSlider) {
			this.settings.speed = Math.max(10, this.settings.speed - 5);
			this.speedSlider.value = String(this.settings.speed);
			this.onSpeedChange({ target: this.speedSlider } as any);
		} else if (e.code === 'KeyM') {
			this.toggleMirrorH();
		} else if (e.code === 'KeyF') {
			this.toggleFullscreen();
		} else if (e.code === 'Escape') {
			if (document.fullscreenElement) {
				document.exitFullscreen();
			}
		}
	}

	private toggleFullscreen() {
		if (!this.scrollContainer) return;
		if (document.fullscreenElement) {
			document.exitFullscreen();
		} else {
			this.scrollContainer.requestFullscreen().catch(() => {});
		}
	}

	private loadScript() {
		const saved = localStorage.getItem(STORAGE_KEY_SCRIPT);
		if (saved) {
			if (this.scriptEditor) this.scriptEditor.value = saved;
			if (this.scriptEditorMobile) this.scriptEditorMobile.value = saved;
			if (this.textContent) {
				this.textContent.textContent = this.formatTextByWordsPerLine(saved);
			}
			this.updateDuration();
		}
	}

	private saveSettings() {
		localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(this.settings));
	}

	private loadSettings() {
		const saved = localStorage.getItem(STORAGE_KEY_SETTINGS);
		if (saved) {
			this.settings = { ...defaultSettings, ...JSON.parse(saved) };
		}
		if (this.speedSlider) this.speedSlider.value = String(this.settings.speed);
		if (this.speedSliderMobile) this.speedSliderMobile.value = String(this.settings.speed);
		if (this.speedDisplayEl) this.speedDisplayEl.textContent = `${this.settings.speed} px/s`;
		if (this.speedValueEl) this.speedValueEl.textContent = `${this.settings.speed} px/s`;
		if (this.fontSizeSlider) this.fontSizeSlider.value = String(this.settings.fontSize);
		if (this.fontValueEl) this.fontValueEl.textContent = `${this.settings.fontSize}px`;
		if (this.textContent) this.textContent.style.fontSize = `${this.settings.fontSize}px`;
		if (this.wordsPerLineSlider) this.wordsPerLineSlider.value = String(this.settings.wordsPerLine || 10);
		if (this.wordsPerLineSliderMobile) this.wordsPerLineSliderMobile.value = String(this.settings.wordsPerLine || 10);
		if (this.wordsDisplayEl) this.wordsDisplayEl.textContent = String(this.settings.wordsPerLine || 10);
		if (this.themeSelect) this.themeSelect.value = this.settings.theme;
	}
}
