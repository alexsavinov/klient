import { Link } from 'react-router';
import { attempt, checkForUpdate, profileUrl, VERSION } from '@/shared/lib';
import { FacebookIcon, InstagramIcon, TopBar } from '@/shared/ui';
import { CONTACTS } from './contacts';
import './about.css';

async function tellAboutUpdate() {
  const loading = await checkForUpdate();
  alert(
    loading ? 'Загружаю новую версию. Вернитесь к списку клиентов, она включится сама.' : 'У вас последняя версия.',
  );
}

export const About = () => (
  <>
    <TopBar title="О нас" back="/" />
    <section className="about">
      <h2>Кратко о Klient</h2>
      <p>
        Klient — картотека для косметологов. Клиенты, процедуры, фото и видео собраны в одном месте, а аллергии и важные
        заметки видны сразу.
      </p>
      <p>Меньше бумажной работы, больше времени на клиентов.</p>
      <p>
        Данные хранятся только на вашем устройстве, приложение никуда их не отправляет. Поэтому время от времени{' '}
        <Link to="/backup">сохраняйте копию</Link>.
      </p>
      {CONTACTS.email && (
        <a className="btn gradient" href={`mailto:${CONTACTS.email}`}>
          Написать нам
        </a>
      )}
    </section>
    {(CONTACTS.facebook || CONTACTS.instagram) && (
      <div className="social">
        {CONTACTS.facebook && (
          <a
            className="round on"
            href={profileUrl('facebook', CONTACTS.facebook)}
            target="_blank"
            rel="noreferrer"
            aria-label="Мы в Facebook"
          >
            <FacebookIcon />
          </a>
        )}
        {CONTACTS.instagram && (
          <a
            className="round on"
            href={profileUrl('instagram', CONTACTS.instagram)}
            target="_blank"
            rel="noreferrer"
            aria-label="Мы в Instagram"
          >
            <InstagramIcon />
          </a>
        )}
        <span className="muted">Мы есть и в социальных сетях</span>
      </div>
    )}
    <p className="version">Версия {VERSION}</p>
    <button type="button" className="btn alt" onClick={() => attempt(tellAboutUpdate)}>
      Проверить обновление
    </button>
  </>
);
