import type { AppLocale } from '@/i18n/archetypes';

/**
 * Privacy policy and terms of the game. Company details follow grade.app/terms-and-conditions.
 * Keep them true: when the game starts to store or send something new, say so here and move LEGAL_DATE.
 */
export const LEGAL_DATE = '2026-12-24';
export const LEGAL_EMAIL = 'info@grade.app';

/** A string is a paragraph, a list is a bulleted list. */
export type LegalDoc = { title: string; sections: { title: string; body: (string | string[])[] }[] };
export type LegalKind = 'privacy' | 'terms';

const COMPANY = 'Megadev OÜ, Sepapaja 6, 15551 Tallinn, Estonia';

export const LEGAL: Record<AppLocale, Record<LegalKind, LegalDoc>> = {
  en: {
    privacy: {
      title: 'Privacy Policy',
      sections: [
        {
          title: '1. Who we are',
          body: [
            'This policy covers the game Grade Business Trainer at trainer.grade-erp.com: the trainer and free play. The Grade work system has its own policy at grade.app/privacy-policy.',
            `The game is run by, and your data is controlled by, ${COMPANY} (registry code 16162803). Write to us at ${LEGAL_EMAIL}.`,
          ],
        },
        {
          title: '2. What we collect',
          body: [
            'You can play without an account. Your free-play company then stays in your browser.',
            'With an account we store:',
            [
              'your email address;',
              'your password, only as a hash that cannot be turned back into the password (not when you sign in with Google);',
              'your company name in the game, which everyone sees in the rating and in the city;',
              'your game progress: the free-play company, rating points, trainer sessions with your decisions, and reports;',
              'your answer about receiving our news and offers, and when you gave it.',
            ],
            'If your company has a name, anyone can see it in the city of free play: its name, level, industry, reputation, building, place in the rating, and the office from inside with its furniture and made-up team. Money, clients, projects and your email are never shown there. You can take the company off the city map in your profile at any time.',
            'To protect accounts from password guessing we count attempts per IP address and per email. These counters are stored only as hashes. Our hosting provider also keeps short-term technical logs, which can include your IP address and browser type.',
          ],
        },
        {
          title: '3. Signing in with Google',
          body: [
            'If you choose to sign in with Google, Google sends us your email address, name and profile picture. We use the email address to create your account and let you in. We do not store your name, picture or Google password, and we have no access to your mail, calendar, contacts or files.',
            'We do not sell data received from Google, do not use it for advertising and do not use it to train AI models. We send you marketing emails only if you separately agree to them. Our use of information received from Google APIs follows the Google API Services User Data Policy, including the Limited Use requirements.',
            'You can remove the game’s access at any time at myaccount.google.com/connections.',
          ],
        },
        {
          title: '4. Why we use it',
          body: [
            [
              'to run the game, save your progress and show the rating and the city (performance of our contract with you);',
              'to keep accounts and the game safe, fix errors and understand which pages are visited (our legitimate interest);',
              'to send service messages about your account, security or changes to these documents (contract and legal obligation);',
              'to send news and offers about our games and Grade products (only with your consent).',
            ],
            'We make no automated decisions that have legal or similarly significant effects on you.',
          ],
        },
        {
          title: '5. Marketing emails',
          body: [
            'We write about new buildings, events and gifts in the game and about Grade products only if you agreed to it: with the box at sign-up or in your profile, or with the button when the game asks once. The box is never ticked in advance, and the game works the same without it.',
            `You can change your mind at any time: in your profile, through the unsubscribe link in any such email, or by writing to ${LEGAL_EMAIL}.`,
          ],
        },
        {
          title: '6. Cookies and browser storage',
          body: [
            'We use only what the game needs: cookies that keep you signed in and protect the sign-in form, a cookie that carries your choice about emails through Google sign-in for up to 10 minutes, and browser storage for your language and your company.',
            'We count visits with Vercel Web Analytics. It uses no cookies and does not follow you to other sites. We show no third-party advertising.',
          ],
        },
        {
          title: '7. Who we share it with',
          body: [
            'We do not sell your data. It is processed for us by:',
            [
              'Vercel (hosting and visit statistics);',
              'Neon (database, stored in Frankfurt, Germany);',
              'Google (only if you sign in with Google);',
              'an email service, when we send you emails.',
            ],
            'Companies in the Grade group that help us run the game may also have access. We disclose data to authorities only when the law requires it. If the game is transferred to another company, we will tell you in advance.',
            'Some of these providers process data in the USA. In that case the transfer is protected by the EU–US Data Privacy Framework or the European Commission’s standard contractual clauses.',
          ],
        },
        {
          title: '8. How long we keep it',
          body: [
            'We keep your account data until you delete the account. “Delete account” in your profile removes your email, company, progress and results from the database at once. Copies in backups disappear as the backups expire.',
          ],
        },
        {
          title: '9. Your rights',
          body: [
            'You can ask for a copy of your data, have it corrected, deleted or transferred, restrict or object to its use, and withdraw consent. Withdrawing consent does not affect what was done before.',
            `Write to ${LEGAL_EMAIL}; we answer within one month. You can also complain to your data protection authority. In Estonia it is the Data Protection Inspectorate, aki.ee.`,
          ],
        },
        {
          title: '10. Children',
          body: [`The accounts are meant for people aged 16 and over. If a younger child has created an account, write to ${LEGAL_EMAIL} and we will delete it.`],
        },
        {
          title: '11. Changes',
          body: ['When this policy changes, we update the date at the top. We will announce important changes in the game or by email. If the translations differ, the English version applies.'],
        },
      ],
    },
    terms: {
      title: 'Terms of Use',
      sections: [
        {
          title: '1. About these terms',
          body: [
            `These terms apply to the game Grade Business Trainer at trainer.grade-erp.com, provided by ${COMPANY} (registry code 16162803). By creating an account or playing, you accept them. If you do not agree, please do not use the game.`,
            'The Grade work system has its own terms at grade.app/terms-and-conditions.',
          ],
        },
        {
          title: '2. The game',
          body: [
            'The game is free. It is a simulation: the companies, clients, money, P&L and ratings are made up. It is not financial, legal or business advice.',
            'Game money, items and rewards have no value outside the game and cannot be exchanged for real money. If we ever offer something for real money, we will show the price and conditions before you pay.',
          ],
        },
        {
          title: '3. Your account',
          body: [
            'You must be at least 16 years old to create an account. Use your own email address and keep your password safe. Tell us if someone else is using your account.',
            'You can delete your account at any time in your profile. This cannot be undone.',
          ],
        },
        {
          title: '4. Fair play',
          body: [
            'Please do not:',
            [
              'choose a company name that is offensive, misleading or belongs to someone else;',
              'use bots, forged requests or bugs to gain an advantage in the rating;',
              'break into the game, overload it or access other people’s accounts;',
              'use the game for anything illegal.',
            ],
            'If someone breaks these rules, we may change the company name, remove results from the rating, or block or delete the account. Where possible, we will explain why.',
          ],
        },
        {
          title: '5. Rights to the game',
          body: ['The game, its art, texts, code and the Grade name and logo belong to us or our licensors. You may play for your own purposes and share screenshots and videos. Your company name stays yours; you let us show it in the rating and in the city.'],
        },
        {
          title: '6. Changes and interruptions',
          body: ['We keep developing the game, so rules, balance and features may change. The game may be unavailable at times, and we may close it. If we do, we will try to warn you in advance. We take care of your progress but cannot promise that it will never be lost.'],
        },
        {
          title: '7. Liability',
          body: ['The game is provided free of charge and as it is. As far as the law allows, we are not liable for indirect losses, lost profit or lost game progress. Nothing in these terms limits liability that cannot be limited by law, or your rights as a consumer.'],
        },
        {
          title: '8. Personal data and emails',
          body: ['The Privacy Policy explains what we store and why. We send marketing emails only if you agree to them, and you can unsubscribe at any time.'],
        },
        {
          title: '9. Law and disputes',
          body: ['These terms are governed by the law of Estonia, and disputes are settled in the courts of Estonia. If you are a consumer, you keep the protection of the law of the country you live in and may go to court there.'],
        },
        {
          title: '10. Changes and contact',
          body: [`When the terms change, we update the date at the top and announce important changes in the game or by email. If the translations differ, the English version applies. Questions: ${LEGAL_EMAIL}.`],
        },
      ],
    },
  },
  ru: {
    privacy: {
      title: 'Политика конфиденциальности',
      sections: [
        {
          title: '1. Кто мы',
          body: [
            'Эта политика относится к игре Grade Business Trainer на trainer.grade-erp.com: к тренажёру и свободной игре. У рабочей системы Grade своя политика: grade.app/privacy-policy.',
            `Игру ведёт и за твои данные отвечает ${COMPANY} (регистрационный номер 16162803). Пиши нам: ${LEGAL_EMAIL}.`,
          ],
        },
        {
          title: '2. Что мы собираем',
          body: [
            'Играть можно без аккаунта. Тогда компания из свободной игры хранится в твоём браузере.',
            'Если есть аккаунт, мы храним:',
            [
              'адрес email;',
              'пароль, только в виде хеша, из которого его нельзя восстановить (при входе через Google пароля нет);',
              'название компании в игре, его видят все в рейтинге и в городе;',
              'игровой прогресс: компанию из свободной игры, очки рейтинга, партии тренажёра с твоими решениями и отчёты;',
              'твой ответ, присылать ли новости и предложения, и когда он дан.',
            ],
            'Если у компании есть название, её видят все в городе свободной игры: название, уровень, отрасль, репутацию, здание, место в рейтинге и офис изнутри с мебелью и вымышленной командой. Деньги, клиентов, проекты и твой email там не показываем. Убрать компанию из города можно в любой момент в профиле.',
            'Чтобы защитить аккаунты от подбора пароля, мы считаем попытки по IP-адресу и email. Эти счётчики хранятся только в виде хешей. Наш хостинг также недолго хранит технические журналы, где могут быть IP-адрес и тип браузера.',
          ],
        },
        {
          title: '3. Вход через Google',
          body: [
            'Если ты входишь через Google, он передаёт нам email, имя и фото профиля. Email нужен, чтобы создать аккаунт и пустить тебя в игру. Имя, фото и пароль от Google мы не храним. Доступа к твоей почте, календарю, контактам и файлам у нас нет.',
            'Данные от Google мы не продаём, не используем для рекламы и для обучения моделей ИИ. Рекламные письма приходят, только если ты отдельно согласишься. Мы используем данные из Google API по правилам Google API Services User Data Policy, включая требования Limited Use.',
            'Отключить доступ игры можно в любой момент: myaccount.google.com/connections.',
          ],
        },
        {
          title: '4. Зачем нам данные',
          body: [
            [
              'чтобы игра работала, сохраняла прогресс и показывала рейтинг и город (договор с тобой);',
              'чтобы защищать аккаунты и игру, исправлять ошибки и понимать, какие страницы открывают (наш законный интерес);',
              'чтобы присылать служебные письма об аккаунте, безопасности и изменениях этих документов (договор и требования закона);',
              'чтобы присылать новости и предложения о наших играх и продуктах Grade (только с твоего согласия).',
            ],
            'Мы не принимаем автоматических решений, которые имеют для тебя юридические или похожие серьёзные последствия.',
          ],
        },
        {
          title: '5. Рекламные письма',
          body: [
            'О новых зданиях, событиях и подарках в игре и о продуктах Grade мы пишем, только если ты согласился: галочкой при регистрации или в профиле либо кнопкой, когда игра один раз об этом спросит. Заранее галочка никогда не стоит, и без неё игра работает так же.',
            `Передумать можно в любой момент: в профиле, по ссылке отписки в каждом таком письме или написав на ${LEGAL_EMAIL}.`,
          ],
        },
        {
          title: '6. Cookie и память браузера',
          body: [
            'Мы используем только то, что нужно игре: cookie для входа и защиты формы входа, cookie, которая до 10 минут помнит твой выбор о письмах при входе через Google, и память браузера для языка и компании.',
            'Посещения мы считаем через Vercel Web Analytics. Он не ставит cookie и не следит за тобой на других сайтах. Чужой рекламы в игре нет.',
          ],
        },
        {
          title: '7. Кому мы передаём данные',
          body: [
            'Мы не продаём твои данные. По нашему поручению их обрабатывают:',
            [
              'Vercel (хостинг и статистика посещений);',
              'Neon (база данных, хранится во Франкфурте, Германия);',
              'Google (только если ты входишь через Google);',
              'почтовый сервис, когда мы отправляем письма.',
            ],
            'Доступ могут получить и компании группы Grade, которые помогают вести игру. Государственным органам мы передаём данные, только когда этого требует закон. Если игра перейдёт к другой компании, мы предупредим заранее.',
            'Часть этих сервисов обрабатывает данные в США. Тогда передачу защищают соглашение EU–US Data Privacy Framework или стандартные договорные условия Еврокомиссии.',
          ],
        },
        {
          title: '8. Сколько мы храним данные',
          body: [
            'Данные аккаунта хранятся, пока ты его не удалишь. Кнопка «Удалить аккаунт» в профиле сразу стирает из базы email, компанию, прогресс и результаты. Из резервных копий они исчезают, когда истекает срок копий.',
          ],
        },
        {
          title: '9. Твои права',
          body: [
            'Ты можешь получить копию своих данных, исправить, удалить или перенести их, ограничить их использование или возразить против него и отозвать согласие. Отзыв не отменяет того, что было сделано раньше.',
            `Пиши на ${LEGAL_EMAIL}, мы ответим в течение месяца. Можно также пожаловаться в орган по защите данных. В Эстонии это Инспекция по защите данных, aki.ee.`,
          ],
        },
        {
          title: '10. Дети',
          body: [`Аккаунты предназначены для людей от 16 лет. Если аккаунт создал ребёнок младше, напиши на ${LEGAL_EMAIL}, и мы его удалим.`],
        },
        {
          title: '11. Изменения',
          body: ['Когда политика меняется, мы обновляем дату вверху. О важных изменениях сообщим в игре или по email. Если переводы расходятся, действует английская версия.'],
        },
      ],
    },
    terms: {
      title: 'Условия использования',
      sections: [
        {
          title: '1. Об условиях',
          body: [
            `Эти условия относятся к игре Grade Business Trainer на trainer.grade-erp.com. Её предоставляет ${COMPANY} (регистрационный номер 16162803). Создавая аккаунт или играя, ты принимаешь условия. Если не согласен, не пользуйся игрой.`,
            'У рабочей системы Grade свои условия: grade.app/terms-and-conditions.',
          ],
        },
        {
          title: '2. Игра',
          body: [
            'Игра бесплатная. Это симуляция: компании, клиенты, деньги, P&L и рейтинги в ней вымышленные. Это не финансовый, юридический или деловой совет.',
            'Игровые деньги, предметы и награды ничего не стоят вне игры, обменять их на настоящие деньги нельзя. Если мы когда-нибудь предложим что-то за настоящие деньги, цену и условия ты увидишь до оплаты.',
          ],
        },
        {
          title: '3. Твой аккаунт',
          body: [
            'Создать аккаунт можно с 16 лет. Указывай свой email и береги пароль. Если кто-то пользуется твоим аккаунтом, напиши нам.',
            'Удалить аккаунт можно в любой момент в профиле. Вернуть его будет нельзя.',
          ],
        },
        {
          title: '4. Честная игра',
          body: [
            'Нельзя:',
            [
              'брать название компании, которое оскорбляет, вводит в заблуждение или принадлежит другому;',
              'использовать ботов, поддельные запросы и ошибки игры ради места в рейтинге;',
              'взламывать игру, перегружать её и заходить в чужие аккаунты;',
              'использовать игру для чего-то незаконного.',
            ],
            'За нарушение мы можем изменить название компании, убрать результат из рейтинга, заблокировать или удалить аккаунт. Если возможно, объясним почему.',
          ],
        },
        {
          title: '5. Права на игру',
          body: ['Игра, её графика, тексты, код, название и логотип Grade принадлежат нам или нашим лицензиарам. Ты можешь играть для себя и делиться снимками и видео. Название твоей компании остаётся твоим, а нам ты разрешаешь показывать его в рейтинге и в городе.'],
        },
        {
          title: '6. Изменения и перерывы',
          body: ['Мы развиваем игру, поэтому правила, баланс и функции могут меняться. Иногда игра может быть недоступна, а когда-нибудь мы можем её закрыть. Тогда постараемся предупредить заранее. Мы бережём твой прогресс, но не можем обещать, что он никогда не потеряется.'],
        },
        {
          title: '7. Ответственность',
          body: ['Игра предоставляется бесплатно и такой, какая она есть. Насколько позволяет закон, мы не отвечаем за косвенные убытки, упущенную выгоду и потерю игрового прогресса. Эти условия не ограничивают ответственность, которую нельзя ограничить по закону, и твои права потребителя.'],
        },
        {
          title: '8. Данные и письма',
          body: ['Что и зачем мы храним, описано в политике конфиденциальности. Рекламные письма приходят только с твоего согласия, отписаться можно в любой момент.'],
        },
        {
          title: '9. Право и споры',
          body: ['К условиям применяется право Эстонии, споры решают суды Эстонии. Если ты потребитель, за тобой остаётся защита закона страны, где ты живёшь, и ты можешь обратиться в суд там.'],
        },
        {
          title: '10. Изменения и контакты',
          body: [`Когда условия меняются, мы обновляем дату вверху, а о важных изменениях сообщаем в игре или по email. Если переводы расходятся, действует английская версия. Вопросы: ${LEGAL_EMAIL}.`],
        },
      ],
    },
  },
  ua: {
    privacy: {
      title: 'Політика конфіденційності',
      sections: [
        {
          title: '1. Хто ми',
          body: [
            'Ця політика стосується гри Grade Business Trainer на trainer.grade-erp.com: тренажера та вільної гри. Робоча система Grade має власну політику: grade.app/privacy-policy.',
            `Гру веде та за твої дані відповідає ${COMPANY} (реєстраційний номер 16162803). Пиши нам: ${LEGAL_EMAIL}.`,
          ],
        },
        {
          title: '2. Що ми збираємо',
          body: [
            'Грати можна без акаунта. Тоді компанія з вільної гри зберігається у твоєму браузері.',
            'Якщо є акаунт, ми зберігаємо:',
            [
              'адресу email;',
              'пароль, лише у вигляді хешу, з якого його не можна відновити (під час входу через Google пароля немає);',
              'назву компанії у грі, її бачать усі в рейтингу та в місті;',
              'ігровий прогрес: компанію з вільної гри, очки рейтингу, партії тренажера з твоїми рішеннями та звіти;',
              'твою відповідь, чи надсилати новини та пропозиції, і коли її дано.',
            ],
            'Якщо компанія має назву, її бачать усі в місті вільної гри: назву, рівень, галузь, репутацію, будівлю, місце в рейтингу та офіс зсередини з меблями й вигаданою командою. Гроші, клієнтів, проєкти та твій email там не показуємо. Прибрати компанію з міста можна будь-коли у профілі.',
            'Щоб захистити акаунти від підбору пароля, ми рахуємо спроби за IP-адресою та email. Ці лічильники зберігаються лише у вигляді хешів. Наш хостинг також недовго зберігає технічні журнали, де можуть бути IP-адреса й тип браузера.',
          ],
        },
        {
          title: '3. Вхід через Google',
          body: [
            'Якщо ти входиш через Google, він передає нам email, ім’я та фото профілю. Email потрібен, щоб створити акаунт і впустити тебе в гру. Ім’я, фото та пароль від Google ми не зберігаємо. Доступу до твоєї пошти, календаря, контактів і файлів ми не маємо.',
            'Дані від Google ми не продаємо, не використовуємо для реклами та для навчання моделей ШІ. Рекламні листи надходять, лише якщо ти окремо погодишся. Ми використовуємо дані з Google API за правилами Google API Services User Data Policy, зокрема вимогами Limited Use.',
            'Вимкнути доступ гри можна будь-коли: myaccount.google.com/connections.',
          ],
        },
        {
          title: '4. Навіщо нам дані',
          body: [
            [
              'щоб гра працювала, зберігала прогрес і показувала рейтинг і місто (договір із тобою);',
              'щоб захищати акаунти та гру, виправляти помилки й розуміти, які сторінки відкривають (наш законний інтерес);',
              'щоб надсилати службові листи про акаунт, безпеку та зміни цих документів (договір і вимоги закону);',
              'щоб надсилати новини та пропозиції про наші ігри й продукти Grade (лише за твоєю згодою).',
            ],
            'Ми не ухвалюємо автоматичних рішень, які мають для тебе юридичні або подібні серйозні наслідки.',
          ],
        },
        {
          title: '5. Рекламні листи',
          body: [
            'Про нові будівлі, події та подарунки у грі й про продукти Grade ми пишемо, лише якщо ти погодився: галочкою під час реєстрації чи у профілі або кнопкою, коли гра один раз про це запитає. Заздалегідь галочка ніколи не стоїть, і без неї гра працює так само.',
            `Передумати можна будь-коли: у профілі, за посиланням для відписки в кожному такому листі або написавши на ${LEGAL_EMAIL}.`,
          ],
        },
        {
          title: '6. Cookie та пам’ять браузера',
          body: [
            'Ми використовуємо лише те, що потрібно грі: cookie для входу та захисту форми входу, cookie, яка до 10 хвилин пам’ятає твій вибір щодо листів під час входу через Google, і пам’ять браузера для мови та компанії.',
            'Відвідування ми рахуємо через Vercel Web Analytics. Він не ставить cookie і не стежить за тобою на інших сайтах. Чужої реклами у грі немає.',
          ],
        },
        {
          title: '7. Кому ми передаємо дані',
          body: [
            'Ми не продаємо твої дані. За нашим дорученням їх обробляють:',
            [
              'Vercel (хостинг і статистика відвідувань);',
              'Neon (база даних, зберігається у Франкфурті, Німеччина);',
              'Google (лише якщо ти входиш через Google);',
              'поштовий сервіс, коли ми надсилаємо листи.',
            ],
            'Доступ можуть мати й компанії групи Grade, які допомагають вести гру. Державним органам ми передаємо дані, лише коли цього вимагає закон. Якщо гра перейде до іншої компанії, ми попередимо заздалегідь.',
            'Частина цих сервісів обробляє дані у США. Тоді передачу захищають угода EU–US Data Privacy Framework або стандартні договірні умови Єврокомісії.',
          ],
        },
        {
          title: '8. Скільки ми зберігаємо дані',
          body: [
            'Дані акаунта зберігаються, доки ти його не видалиш. Кнопка «Видалити акаунт» у профілі одразу стирає з бази email, компанію, прогрес і результати. З резервних копій вони зникають, коли спливає термін копій.',
          ],
        },
        {
          title: '9. Твої права',
          body: [
            'Ти можеш отримати копію своїх даних, виправити, видалити або перенести їх, обмежити їх використання чи заперечити проти нього та відкликати згоду. Відкликання не скасовує того, що було зроблено раніше.',
            `Пиши на ${LEGAL_EMAIL}, ми відповімо протягом місяця. Можна також поскаржитися до органу із захисту даних. В Естонії це Інспекція із захисту даних, aki.ee.`,
          ],
        },
        {
          title: '10. Діти',
          body: [`Акаунти призначені для людей від 16 років. Якщо акаунт створила молодша дитина, напиши на ${LEGAL_EMAIL}, і ми його видалимо.`],
        },
        {
          title: '11. Зміни',
          body: ['Коли політика змінюється, ми оновлюємо дату вгорі. Про важливі зміни повідомимо у грі або на email. Якщо переклади розходяться, діє англійська версія.'],
        },
      ],
    },
    terms: {
      title: 'Умови використання',
      sections: [
        {
          title: '1. Про умови',
          body: [
            `Ці умови стосуються гри Grade Business Trainer на trainer.grade-erp.com. Її надає ${COMPANY} (реєстраційний номер 16162803). Створюючи акаунт або граючи, ти приймаєш умови. Якщо не згоден, не користуйся грою.`,
            'Робоча система Grade має власні умови: grade.app/terms-and-conditions.',
          ],
        },
        {
          title: '2. Гра',
          body: [
            'Гра безкоштовна. Це симуляція: компанії, клієнти, гроші, P&L і рейтинги в ній вигадані. Це не фінансова, юридична чи ділова порада.',
            'Ігрові гроші, предмети та нагороди нічого не варті поза грою, обміняти їх на справжні гроші не можна. Якщо ми колись запропонуємо щось за справжні гроші, ціну та умови ти побачиш до оплати.',
          ],
        },
        {
          title: '3. Твій акаунт',
          body: [
            'Створити акаунт можна з 16 років. Вказуй свій email і бережи пароль. Якщо хтось користується твоїм акаунтом, напиши нам.',
            'Видалити акаунт можна будь-коли у профілі. Повернути його буде неможливо.',
          ],
        },
        {
          title: '4. Чесна гра',
          body: [
            'Не можна:',
            [
              'брати назву компанії, яка ображає, вводить в оману або належить іншому;',
              'використовувати ботів, підроблені запити та помилки гри заради місця в рейтингу;',
              'зламувати гру, перевантажувати її та заходити в чужі акаунти;',
              'використовувати гру для чогось незаконного.',
            ],
            'За порушення ми можемо змінити назву компанії, прибрати результат із рейтингу, заблокувати або видалити акаунт. Якщо можливо, пояснимо чому.',
          ],
        },
        {
          title: '5. Права на гру',
          body: ['Гра, її графіка, тексти, код, назва й логотип Grade належать нам або нашим ліцензіарам. Ти можеш грати для себе та ділитися знімками й відео. Назва твоєї компанії залишається твоєю, а нам ти дозволяєш показувати її в рейтингу та в місті.'],
        },
        {
          title: '6. Зміни та перерви',
          body: ['Ми розвиваємо гру, тому правила, баланс і функції можуть змінюватися. Іноді гра може бути недоступна, а колись ми можемо її закрити. Тоді постараємося попередити заздалегідь. Ми бережемо твій прогрес, але не можемо обіцяти, що він ніколи не загубиться.'],
        },
        {
          title: '7. Відповідальність',
          body: ['Гра надається безкоштовно й такою, якою вона є. Наскільки дозволяє закон, ми не відповідаємо за непрямі збитки, втрачену вигоду та втрату ігрового прогресу. Ці умови не обмежують відповідальність, яку не можна обмежити за законом, і твої права споживача.'],
        },
        {
          title: '8. Дані та листи',
          body: ['Що й навіщо ми зберігаємо, описано в політиці конфіденційності. Рекламні листи надходять лише за твоєю згодою, відписатися можна будь-коли.'],
        },
        {
          title: '9. Право та спори',
          body: ['До умов застосовується право Естонії, спори вирішують суди Естонії. Якщо ти споживач, за тобою залишається захист закону країни, де ти живеш, і ти можеш звернутися до суду там.'],
        },
        {
          title: '10. Зміни та контакти',
          body: [`Коли умови змінюються, ми оновлюємо дату вгорі, а про важливі зміни повідомляємо у грі або на email. Якщо переклади розходяться, діє англійська версія. Питання: ${LEGAL_EMAIL}.`],
        },
      ],
    },
  },
  es: {
    privacy: {
      title: 'Política de privacidad',
      sections: [
        {
          title: '1. Quiénes somos',
          body: [
            'Esta política cubre el juego Grade Business Trainer en trainer.grade-erp.com: el simulador y el juego libre. El sistema de trabajo Grade tiene su propia política en grade.app/privacy-policy.',
            `El responsable del juego y de tus datos es ${COMPANY} (número de registro 16162803). Escríbenos a ${LEGAL_EMAIL}.`,
          ],
        },
        {
          title: '2. Qué datos recogemos',
          body: [
            'Puedes jugar sin cuenta. En ese caso, tu empresa del juego libre se guarda en tu navegador.',
            'Si tienes cuenta, guardamos:',
            [
              'tu correo electrónico;',
              'tu contraseña, solo como un hash del que no se puede recuperar (si entras con Google no hay contraseña);',
              'el nombre de tu empresa en el juego, que todos ven en la clasificación y en la ciudad;',
              'tu progreso: la empresa del juego libre, los puntos de la clasificación, las partidas del simulador con tus decisiones y los informes;',
              'tu respuesta sobre recibir novedades y ofertas, y cuándo la diste.',
            ],
            'Si tu empresa tiene nombre, cualquiera la ve en la ciudad del juego libre: su nombre, nivel, sector, reputación, edificio, puesto en la clasificación y la oficina por dentro, con sus muebles y su equipo ficticio. Nunca mostramos allí el dinero, los clientes, los proyectos ni tu email. Puedes quitar la empresa de la ciudad en tu perfil cuando quieras.',
            'Para proteger las cuentas contra intentos de adivinar contraseñas, contamos los intentos por dirección IP y por correo. Estos contadores se guardan solo como hashes. Nuestro proveedor de alojamiento también conserva por poco tiempo registros técnicos que pueden incluir tu dirección IP y tipo de navegador.',
          ],
        },
        {
          title: '3. Entrar con Google',
          body: [
            'Si entras con Google, Google nos envía tu correo, tu nombre y tu foto de perfil. Usamos el correo para crear tu cuenta y dejarte entrar. No guardamos tu nombre, tu foto ni tu contraseña de Google, y no tenemos acceso a tus mensajes, calendario, contactos o archivos.',
            'No vendemos los datos recibidos de Google ni los usamos para publicidad o para entrenar modelos de IA. Solo te enviamos correos promocionales si los aceptas por separado. Usamos la información recibida de las API de Google según la Google API Services User Data Policy, incluidos los requisitos de Limited Use.',
            'Puedes quitar el acceso del juego en cualquier momento en myaccount.google.com/connections.',
          ],
        },
        {
          title: '4. Para qué los usamos',
          body: [
            [
              'para que el juego funcione, guarde tu progreso y muestre la clasificación y la ciudad (contrato contigo);',
              'para proteger las cuentas y el juego, corregir errores y saber qué páginas se visitan (nuestro interés legítimo);',
              'para enviar mensajes de servicio sobre tu cuenta, la seguridad o cambios en estos documentos (contrato y obligación legal);',
              'para enviar novedades y ofertas de nuestros juegos y productos de Grade (solo con tu consentimiento).',
            ],
            'No tomamos decisiones automatizadas que tengan efectos legales o similares para ti.',
          ],
        },
        {
          title: '5. Correos promocionales',
          body: [
            'Escribimos sobre nuevos edificios, eventos y regalos del juego y sobre productos de Grade solo si lo aceptaste: con la casilla al registrarte o en tu perfil, o con el botón cuando el juego lo pregunte una vez. La casilla nunca está marcada de antemano, y el juego funciona igual sin ella.',
            `Puedes cambiar de opinión en cualquier momento: en tu perfil, con el enlace para darte de baja de cada correo o escribiendo a ${LEGAL_EMAIL}.`,
          ],
        },
        {
          title: '6. Cookies y memoria del navegador',
          body: [
            'Usamos solo lo que el juego necesita: cookies que mantienen tu sesión y protegen el formulario de entrada, una cookie que recuerda hasta 10 minutos tu elección sobre los correos al entrar con Google, y la memoria del navegador para tu idioma y tu empresa.',
            'Contamos las visitas con Vercel Web Analytics. No usa cookies ni te sigue en otros sitios. No mostramos publicidad de terceros.',
          ],
        },
        {
          title: '7. Con quién los compartimos',
          body: [
            'No vendemos tus datos. Los procesan por encargo nuestro:',
            [
              'Vercel (alojamiento y estadísticas de visitas);',
              'Neon (base de datos, en Fráncfort, Alemania);',
              'Google (solo si entras con Google);',
              'un servicio de correo, cuando te enviamos mensajes.',
            ],
            'También pueden tener acceso las empresas del grupo Grade que nos ayudan con el juego. Entregamos datos a las autoridades solo cuando la ley lo exige. Si el juego pasa a otra empresa, te avisaremos antes.',
            'Algunos de estos proveedores procesan datos en Estados Unidos. En ese caso, la transferencia está protegida por el EU–US Data Privacy Framework o por las cláusulas contractuales tipo de la Comisión Europea.',
          ],
        },
        {
          title: '8. Cuánto tiempo los guardamos',
          body: [
            'Guardamos los datos de tu cuenta hasta que la elimines. «Eliminar cuenta» en tu perfil borra al instante de la base de datos tu correo, empresa, progreso y resultados. Las copias de seguridad desaparecen cuando vencen.',
          ],
        },
        {
          title: '9. Tus derechos',
          body: [
            'Puedes pedir una copia de tus datos, corregirlos, eliminarlos o trasladarlos, limitar su uso u oponerte a él y retirar tu consentimiento. Retirarlo no afecta lo hecho antes.',
            `Escribe a ${LEGAL_EMAIL}; respondemos en un mes. También puedes reclamar ante tu autoridad de protección de datos. En Estonia es la Inspección de Protección de Datos, aki.ee.`,
          ],
        },
        {
          title: '10. Menores',
          body: [`Las cuentas son para personas de 16 años o más. Si un menor de esa edad creó una cuenta, escribe a ${LEGAL_EMAIL} y la eliminaremos.`],
        },
        {
          title: '11. Cambios',
          body: ['Cuando cambie esta política, actualizaremos la fecha de arriba. Avisaremos de los cambios importantes en el juego o por correo. Si las traducciones difieren, vale la versión en inglés.'],
        },
      ],
    },
    terms: {
      title: 'Términos de uso',
      sections: [
        {
          title: '1. Sobre estos términos',
          body: [
            `Estos términos se aplican al juego Grade Business Trainer en trainer.grade-erp.com, ofrecido por ${COMPANY} (número de registro 16162803). Al crear una cuenta o jugar, los aceptas. Si no estás de acuerdo, no uses el juego.`,
            'El sistema de trabajo Grade tiene sus propios términos en grade.app/terms-and-conditions.',
          ],
        },
        {
          title: '2. El juego',
          body: [
            'El juego es gratis. Es una simulación: las empresas, los clientes, el dinero, el P&L y las clasificaciones son ficticios. No es asesoría financiera, legal ni de negocios.',
            'El dinero, los objetos y los premios del juego no tienen valor fuera de él y no se pueden cambiar por dinero real. Si algún día ofrecemos algo por dinero real, verás el precio y las condiciones antes de pagar.',
          ],
        },
        {
          title: '3. Tu cuenta',
          body: [
            'Debes tener al menos 16 años para crear una cuenta. Usa tu propio correo y cuida tu contraseña. Avísanos si otra persona usa tu cuenta.',
            'Puedes eliminar tu cuenta en cualquier momento en tu perfil. No se puede deshacer.',
          ],
        },
        {
          title: '4. Juego limpio',
          body: [
            'No está permitido:',
            [
              'usar un nombre de empresa ofensivo, engañoso o que pertenezca a otra persona;',
              'usar bots, solicitudes falsas o errores del juego para ganar ventaja en la clasificación;',
              'vulnerar o sobrecargar el juego, ni entrar en cuentas ajenas;',
              'usar el juego para algo ilegal.',
            ],
            'Si alguien incumple estas reglas, podemos cambiar el nombre de la empresa, quitar resultados de la clasificación, o bloquear o eliminar la cuenta. Cuando sea posible, explicaremos por qué.',
          ],
        },
        {
          title: '5. Derechos sobre el juego',
          body: ['El juego, su arte, textos, código, y el nombre y logotipo de Grade son nuestros o de nuestros licenciantes. Puedes jugar para ti y compartir capturas y videos. El nombre de tu empresa sigue siendo tuyo; nos permites mostrarlo en la clasificación y en la ciudad.'],
        },
        {
          title: '6. Cambios e interrupciones',
          body: ['Seguimos desarrollando el juego, así que las reglas, el equilibrio y las funciones pueden cambiar. A veces puede no estar disponible, y algún día podríamos cerrarlo. En ese caso, intentaremos avisarte antes. Cuidamos tu progreso, pero no podemos prometer que nunca se pierda.'],
        },
        {
          title: '7. Responsabilidad',
          body: ['El juego se ofrece gratis y tal como es. Hasta donde permite la ley, no respondemos por pérdidas indirectas, ganancias perdidas ni pérdida de progreso. Nada en estos términos limita la responsabilidad que la ley no permite limitar, ni tus derechos como consumidor.'],
        },
        {
          title: '8. Datos y correos',
          body: ['La política de privacidad explica qué guardamos y para qué. Solo enviamos correos promocionales si los aceptas, y puedes darte de baja en cualquier momento.'],
        },
        {
          title: '9. Ley y disputas',
          body: ['Estos términos se rigen por la ley de Estonia y las disputas se resuelven en sus tribunales. Si eres consumidor, conservas la protección de la ley del país donde vives y puedes acudir a los tribunales de allí.'],
        },
        {
          title: '10. Cambios y contacto',
          body: [`Cuando cambien los términos, actualizaremos la fecha de arriba y avisaremos de los cambios importantes en el juego o por correo. Si las traducciones difieren, vale la versión en inglés. Preguntas: ${LEGAL_EMAIL}.`],
        },
      ],
    },
  },
};
