/** Учебный рейд: стек до 1 марта 2027. Стабильные id, чтобы не затирать прогресс. */

export const STACK_DEADLINE = '2027-03-01';

const step = (id, text) => ({ id, text, done: false });

export function stackQuests() {
  return [
    {
      id: 'stack-git',
      title: 'Git: следы охотника',
      rank: 'D',
      reward: 120,
      due: '2026-12-20',
      done: false,
      bonusPaid: false,
      desc: 'Дедлайн 20 декабря. Без этого репозиторий не поднять.',
      steps: [
        step('stack-git-1', 'Учебный репозиторий: init, осмысленный коммит, .gitignore'),
        step('stack-git-2', 'Ветка feature, merge в main и один rebase'),
        step('stack-git-3', 'Вручную разрешить конфликт слияния'),
        step('stack-git-4', 'Понять разницу revert и reset и применить revert'),
        step('stack-git-5', 'Оформить изменения как pull request и прочитать свой diff'),
      ],
    },
    {
      id: 'stack-ts',
      title: 'TypeScript: язык контрактов',
      rank: 'C',
      reward: 160,
      due: '2026-12-31',
      done: false,
      bonusPaid: false,
      desc: 'Дедлайн 31 декабря. strict, без any как костыля.',
      steps: [
        step('stack-ts-1', 'Типы, union, literal и сужение через if / switch'),
        step('stack-ts-2', 'Интерфейс, type и generic на функции'),
        step('stack-ts-3', 'Типизировать модуль так, чтобы any не понадобился'),
        step('stack-ts-4', 'Включить strict и закрыть ошибки компилятора'),
        step('stack-ts-5', 'Объяснить Pick, Omit и Partial на своём примере'),
      ],
    },
    {
      id: 'stack-react',
      title: 'React: интерфейс игрока',
      rank: 'B',
      reward: 200,
      due: '2027-01-18',
      done: false,
      bonusPaid: false,
      desc: 'Дедлайн 18 января. Компоненты на TypeScript, не копия туториала.',
      steps: [
        step('stack-react-1', 'Компонент, props, state и список с устойчивым key'),
        step('stack-react-2', 'Форма: контролируемые поля и простая валидация'),
        step('stack-react-3', 'useEffect: загрузка данных и очистка подписки'),
        step('stack-react-4', 'Поднять состояние и разрезать экран на компоненты'),
        step('stack-react-5', 'Пет-проект: список задач с фильтром на React + TS'),
      ],
    },
    {
      id: 'stack-node',
      title: 'Node.js: ядро системы',
      rank: 'B',
      reward: 200,
      due: '2027-01-31',
      done: false,
      bonusPaid: false,
      desc: 'Дедлайн 31 января. REST, ошибки, конфиг из окружения.',
      steps: [
        step('stack-node-1', 'HTTP API: создать, прочитать, изменить и удалить сущность'),
        step('stack-node-2', 'Проверять вход и отдавать ошибки одним форматом'),
        step('stack-node-3', 'async/await: не потерять отказ промиса'),
        step('stack-node-4', 'Разложить код на роуты, сервис и конфиг из env'),
        step('stack-node-5', 'Лог запроса и маршрут проверки живости сервиса'),
      ],
    },
    {
      id: 'stack-pg',
      title: 'PostgreSQL: архив подземелья',
      rank: 'B',
      reward: 180,
      due: '2027-02-08',
      done: false,
      bonusPaid: false,
      desc: 'Дедлайн 8 февраля. Схема, связи, транзакция, индекс.',
      steps: [
        step('stack-pg-1', 'Таблицы, первичный и внешний ключ, миграция'),
        step('stack-pg-2', 'Запрос с JOIN и условием отбора'),
        step('stack-pg-3', 'Транзакция на две связанные записи'),
        step('stack-pg-4', 'Индекс под частый фильтр и просмотр плана EXPLAIN'),
        step('stack-pg-5', 'Сохранить сущность из Node в Postgres'),
      ],
    },
    {
      id: 'stack-redis',
      title: 'Redis: краткая память',
      rank: 'C',
      reward: 140,
      due: '2027-02-14',
      done: false,
      bonusPaid: false,
      desc: 'Дедлайн 14 февраля. Кэш с временем жизни и сброс при записи.',
      steps: [
        step('stack-redis-1', 'Положить ответ API в ключ с TTL'),
        step('stack-redis-2', 'Сбросить кэш, когда данные изменились'),
        step('stack-redis-3', 'Счётчик запросов или простой лимит по ключу'),
        step('stack-redis-4', 'Записать, в каком случае устаревший кэш опасен'),
      ],
    },
    {
      id: 'stack-mq',
      title: 'Очередь сообщений',
      rank: 'C',
      reward: 160,
      due: '2027-02-20',
      done: false,
      bonusPaid: false,
      desc: 'Дедлайн 20 февраля. RabbitMQ или аналог: публикация, подтверждение, повтор.',
      steps: [
        step('stack-mq-1', 'Поднять брокер и опубликовать задачу из API'),
        step('stack-mq-2', 'Воркер читает сообщение и подтверждает обработку'),
        step('stack-mq-3', 'При ошибке повторить задачу или отложить её в сторону'),
        step('stack-mq-4', 'Тяжёлую работу убрать из HTTP-запроса в очередь'),
      ],
    },
    {
      id: 'stack-docker',
      title: 'Docker: портал стенда',
      rank: 'A',
      reward: 180,
      due: '2027-02-25',
      done: false,
      bonusPaid: false,
      desc: 'Дедлайн 25 февраля. Приложение, база и Redis поднимаются одной командой.',
      steps: [
        step('stack-docker-1', 'Dockerfile для Node-сервиса'),
        step('stack-docker-2', 'Compose: приложение, Postgres и Redis'),
        step('stack-docker-3', 'Секреты через env, данные базы в volume'),
        step('stack-docker-4', 'Поднять весь стенд одной командой и проверить health'),
      ],
    },
    {
      id: 'stack-qa',
      title: 'QA-automation: проверка Системы',
      rank: 'A',
      reward: 200,
      due: '2027-03-01',
      done: false,
      bonusPaid: false,
      desc: 'Дедлайн 1 марта. Автотесты, которые запускаются одной командой.',
      steps: [
        step('stack-qa-1', 'Выбрать раннер: Vitest или Jest, плюс Playwright или Supertest'),
        step('stack-qa-2', 'Пять тестов на чистую логику, без сети'),
        step('stack-qa-3', 'Три теста HTTP API: успех, ошибка входа, пустой результат'),
        step('stack-qa-4', 'Два сквозных сценария: создать сущность и прочитать её'),
        step('stack-qa-5', 'npm test поднимает и прогоняет набор без ручных шагов'),
      ],
    },
    {
      id: 'stack-raid',
      title: 'Рейд: сервис на всём стеке',
      rank: 'S',
      reward: 300,
      due: '2027-03-01',
      done: false,
      bonusPaid: false,
      desc: 'Финал к 1 марта. Один проект собирает Git, React, TS, Node, Postgres, Redis, очередь, Docker и тесты.',
      steps: [
        step('stack-raid-1', 'UI на React + TypeScript ходит в свой Node API'),
        step('stack-raid-2', 'Данные лежат в Postgres, горячий ответ кэшируется в Redis'),
        step('stack-raid-3', 'Фоновая задача уходит в очередь, а не выполняется в запросе'),
        step('stack-raid-4', 'Стенд описан в Docker Compose'),
        step('stack-raid-5', 'README: как поднять проект и как прогнать тесты'),
      ],
    },
  ];
}

export function applyCurriculum(state) {
  const incoming = stackQuests();
  const have = new Set((state.mainQuests || []).map((q) => q.id));
  const mainQuests = [...(state.mainQuests || [])];
  for (const quest of incoming) {
    if (!have.has(quest.id)) mainQuests.push(quest);
  }
  const dailies = [...(state.dailies || [])];
  if (!dailies.some((d) => d.id === 'd-study')) {
    dailies.push({ id: 'd-study', text: 'Учёба стека · 60 минут', xp: 20, done: false, gained: 0, timerTotal: 60 * 60, timerLeft: 60 * 60, timerEndsAt: null });
  }
  const milestones = [...(state.milestones || [])];
  if (!milestones.some((m) => m.key === 'stack-deadline')) {
    milestones.push({
      id: 'stack-deadline',
      date: STACK_DEADLINE,
      kind: 'deadline',
      key: 'stack-deadline',
      title: 'Дедлайн: освоить стек до марта',
    });
  }
  return { ...state, mainQuests, dailies, milestones };
}
