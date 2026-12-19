import { Component } from 'react';
import { clearSave, seedState } from '../game/reducer';

/** Ловит ошибки React и показывает экран восстановления вместо чёрного экрана. */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[СИСТЕМА] критическая ошибка интерфейса:', error, info);
  }

  recover = () => {
    this.setState({ error: null });
  };

  hardReset = () => {
    clearSave();
    sessionStorage.removeItem('solo-booted');
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-abyss p-6 text-frost">
        <div className="holo-panel corners max-w-md p-6 text-center">
          <div className="font-display text-xl font-bold uppercase tracking-[0.3em] text-danger glow-text">
            Сбой Системы
          </div>
          <p className="mt-4 font-mono text-[11px] leading-relaxed text-ghost">
            Интерфейс Игрока перестал отвечать. Прогресс в браузере не затронут — попробуйте перезагрузить модуль.
          </p>
          <p className="mt-2 font-mono text-[9px] text-danger/80">{String(this.state.error?.message || this.state.error)}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={this.recover}
              className="border border-neon/50 bg-neon/10 px-4 py-2 font-display text-xs font-bold uppercase tracking-widest text-neon"
            >
              Повторить
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="border border-white/15 px-4 py-2 font-mono text-[10px] tracking-widest text-frost"
            >
              Обновить страницу
            </button>
            <button
              type="button"
              onClick={this.hardReset}
              className="border border-danger/40 px-4 py-2 font-mono text-[10px] tracking-widest text-danger"
            >
              Сброс + демо-профиль
            </button>
          </div>
          <p className="mt-4 font-mono text-[9px] text-ghost/60">
            Демо после сброса: {seedState().name}, ур. 5
          </p>
        </div>
      </div>
    );
  }
}