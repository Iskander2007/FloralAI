import type { Locale } from "./i18n";

type Copy = {
    skip: string; navigation: string; footerNavigation: string; demoNav: string;
    how: string; pricing: string; faq: string; login: string; close: string; menu: string;
    kicker: string; title: string; lead: string; start: string; tryDemo: string; trialNote: string;
    demoTitle: string; sampleQuestion: string; sampleAnswer: string; demoPrompts: string;
    prompts: string[]; message: string; send: string; demoDisclosure: string; demoFallback: string; fullDemo: string;
    steps: [string, string][]; pricingLead: string; planLabel: string; priceLabel: string; choose: string;
    planNote: string; paymentTitle: string; paymentDescription: string; questions: [string, string][];
};

export const landingCopy: Record<Locale, Copy> = {
    ru: {
        skip: "К содержимому", navigation: "Основная навигация", footerNavigation: "Ссылки внизу страницы",
        demoNav: "Демо", how: "Подключение", pricing: "Тарифы", faq: "Вопросы", login: "Войти", close: "Закрыть меню", menu: "Открыть меню",
        kicker: "Для цветочных магазинов",
        title: "Заявки на букеты из Telegram.",
        lead: "Клиент выбирает букет в Telegram. Вы получаете заявку с контактами и деталями доставки.",
        start: "Создать магазин", tryDemo: "Посмотреть демо", trialNote: "7 дней бесплатно. Затем от 9 950 ₸/мес.",
        demoTitle: "Пример диалога", sampleQuestion: "Нужен букет до 15 000 ₸.",
        sampleAnswer: "Есть весенний букет. Наличие и доставку подтвердит флорист.",
        demoPrompts: "Примеры вопросов", prompts: ["Какие цены?", "Есть доставка?", "Как оплатить?"],
        message: "Спросите о букетах", send: "Отправить сообщение", demoDisclosure: "Учебный каталог. Заказ не создаётся.",
        demoFallback: "Здесь можно спросить о ценах, доставке и оплате. Полный сценарий заказа — по ссылке над чатом.", fullDemo: "Сценарий заказа",
        steps: [
            ["Магазин", "Укажите название, часы работы и условия доставки."],
            ["Каталог", "Добавьте свои фотографии букетов и цены."],
            ["Telegram", "Подключите бота и поделитесь ссылкой. Заявки появятся в кабинете."],
        ],
        pricingLead: "7 дней на пробу, без карты.", planLabel: "Тариф", priceLabel: "В месяц", choose: "Выбрать",
        planNote: "Оба тарифа сейчас включают одинаковые функции: профиль магазина, каталог, Telegram и заявки.",
        paymentTitle: "Оплата через Kaspi",
        paymentDescription: "Переведите сумму на номер Kaspi из кабинета и нажмите «Я перевёл». Владелец проверит поступление и продлит доступ.",
        questions: [
            ["Как оплачивается подписка?", "Выберите тариф в кабинете и переведите сумму на указанный номер Kaspi. Нажмите «Я перевёл» — владелец проверит поступление и активирует подписку."],
            ["Кто подтверждает наличие и доставку?", "Владелец магазина. Помощник показывает сохранённый каталог и собирает пожелания клиента."],
            ["Кто видит данные клиентов?", "Заявки доступны только владельцу аккаунта. Другие магазины не видят ваши контакты и заказы."],
        ],
    },
    en: {
        skip: "Skip to content", navigation: "Main navigation", footerNavigation: "Footer links",
        demoNav: "Demo", how: "Setup", pricing: "Pricing", faq: "Questions", login: "Log in", close: "Close menu", menu: "Open menu",
        kicker: "For flower shops", title: "Bouquet enquiries from Telegram.",
        lead: "Customers choose a bouquet in Telegram. You receive an enquiry with their contact and delivery details.",
        start: "Create your shop", tryDemo: "See the demo", trialNote: "7 days free. Then from 9,950 ₸/month.",
        demoTitle: "Example conversation", sampleQuestion: "A bouquet under 15,000 ₸, please.",
        sampleAnswer: "The spring bouquet fits. The florist will confirm availability and delivery.",
        demoPrompts: "Example questions", prompts: ["What are the prices?", "Do you deliver?", "How can I pay?"],
        message: "Ask about bouquets", send: "Send message", demoDisclosure: "Sample catalog. No order is created.",
        demoFallback: "Ask about prices, delivery or payment. The link above opens the complete order flow.", fullDemo: "Order flow",
        steps: [
            ["Shop", "Set your name, opening hours and delivery terms."],
            ["Catalog", "Add your own bouquet photos and prices."],
            ["Telegram", "Connect your bot and share its link. Enquiries appear in your workspace."],
        ],
        pricingLead: "7 days to try it. No card needed.", planLabel: "Plan", priceLabel: "Per month", choose: "Choose",
        planNote: "Both plans currently include the same features: shop profile, catalog, Telegram and enquiries.",
        paymentTitle: "Pay through Kaspi",
        paymentDescription: "Transfer the amount to the Kaspi number in your workspace and select “I have transferred”. The owner verifies receipt and extends access.",
        questions: [
            ["How do I pay for a subscription?", "Choose a plan in your workspace, transfer the amount to the Kaspi number shown and select “I have transferred”. The owner verifies receipt and activates your subscription."],
            ["Who confirms availability and delivery?", "The shop owner. The assistant shows the saved catalog and collects the customer's preferences."],
            ["Who can see customer details?", "Only the account owner can access enquiries. Other shops cannot see your customers or orders."],
        ],
    },
    kk: {
        skip: "Мазмұнға өту", navigation: "Негізгі навигация", footerNavigation: "Төменгі сілтемелер",
        demoNav: "Демо", how: "Қосу", pricing: "Тарифтер", faq: "Сұрақтар", login: "Кіру", close: "Мәзірді жабу", menu: "Мәзірді ашу",
        kicker: "Гүл дүкендеріне арналған", title: "Telegram арқылы гүлге өтінімдер.",
        lead: "Клиент гүл шоғын Telegram-да таңдайды. Байланыс пен жеткізу мәліметтері бар өтінім кабинетіңізге түседі.",
        start: "Дүкен ашу", tryDemo: "Демоны көру", trialNote: "7 күн тегін. Кейін айына 9 950 ₸ бастап.",
        demoTitle: "Диалог мысалы", sampleQuestion: "15 000 ₸ дейін гүл шоғы керек.",
        sampleAnswer: "Көктемгі гүл шоғы бар. Бар-жоғын және жеткізуді флорист растайды.",
        demoPrompts: "Сұрақ мысалдары", prompts: ["Бағасы қанша?", "Жеткізу бар ма?", "Қалай төлеймін?"],
        message: "Гүлдер туралы сұраңыз", send: "Хабарлама жіберу", demoDisclosure: "Каталог мысалы. Тапсырыс жасалмайды.",
        demoFallback: "Баға, жеткізу немесе төлем туралы сұраңыз. Толық тапсырыс жолы — чат үстіндегі сілтемеде.", fullDemo: "Тапсырыс жолы",
        steps: [
            ["Дүкен", "Атауын, жұмыс уақытын және жеткізу шарттарын көрсетіңіз."],
            ["Каталог", "Гүлдердің өз фотосуреттеріңіз бен бағаларын қосыңыз."],
            ["Telegram", "Ботты қосып, сілтемесін бөлісіңіз. Өтінімдер кабинетке түседі."],
        ],
        pricingLead: "Сынауға 7 күн. Карта қажет емес.", planLabel: "Тариф", priceLabel: "Айына", choose: "Таңдау",
        planNote: "Екі тарифте де бірдей мүмкіндіктер бар: дүкен профилі, каталог, Telegram және өтінімдер.",
        paymentTitle: "Kaspi арқылы төлеу",
        paymentDescription: "Кабинетте көрсетілген Kaspi нөміріне соманы аударып, «Аудардым» батырмасын басыңыз. Иесі түсімді тексеріп, қолжетімділікті ұзартады.",
        questions: [
            ["Жазылым қалай төленеді?", "Кабинетте тарифті таңдап, көрсетілген Kaspi нөміріне соманы аударыңыз. «Аудардым» батырмасын басыңыз — иесі түсімді тексеріп, жазылымды іске қосады."],
            ["Тауардың бар-жоғын және жеткізуді кім растайды?", "Дүкен иесі. Көмекші сақталған каталогты көрсетіп, клиент тілегін жинайды."],
            ["Клиент мәліметтерін кім көреді?", "Өтінімдер тек аккаунт иесіне қолжетімді. Басқа дүкендер клиенттеріңіз бен тапсырыстарыңызды көрмейді."],
        ],
    },
};
