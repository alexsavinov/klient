import './install.css';

export const Install = ({ onSkip }: { onSkip: () => void }) => (
  <>
    <img className="logo" src="./icon-180.png" alt="" />
    <h1 className="center">Klient</h1>
    <p className="center muted">Картотека клиентов. Установите на iPhone бесплатно, без App Store</p>
    <ol className="steps card">
      <li>
        Откройте эту страницу в <b>Safari</b>, если она открылась внутри Telegram, Instagram или другого приложения.
      </li>
      <li>
        Нажмите <b>«Поделиться»</b> (квадрат со стрелкой вверх). Если кнопки не видно, сначала нажмите <b>«···»</b>.
      </li>
      <li>
        Выберите <b>«На экран „Домой“»</b> и нажмите <b>«Добавить»</b>.
      </li>
      <li>Запускайте Klient с экрана «Домой».</li>
    </ol>
    <button type="button" className="btn alt" onClick={onSkip}>
      Просто посмотреть в браузере
    </button>
    <p className="muted center">Записи, сделанные в браузере, не перейдут в установленное приложение.</p>
  </>
);
