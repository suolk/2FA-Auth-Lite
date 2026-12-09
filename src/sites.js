// 网站名称 → URL 映射表
// key 统一小写，匹配时不区分大小写
export const SITE_URL_MAP = {
    // ========== Core Dev ==========
    github: "https://github.com",
    gitlab: "https://gitlab.com",
    bitbucket: "https://bitbucket.org",
    npm: "https://npmjs.com",
    docker: "https://hub.docker.com",
    heroku: "https://heroku.com",
    vercel: "https://vercel.com",
    netlify: "https://netlify.com",
    cloudflare: "https://cloudflare.com",
    digitalocean: "https://digitalocean.com",
    stripe: "https://stripe.com",

    // ========== Big Tech ==========
    google: "https://google.com",
    microsoft: "https://microsoft.com",
    apple: "https://appleid.apple.com",
    amazon: "https://amazon.com",

    // ========== Cloud Platforms ==========
    aws: "https://aws.amazon.com",
    gcp: "https://cloud.google.com",
    azure: "https://azure.microsoft.com",
    oracle: "https://cloud.oracle.com",
    linode: "https://linode.com",
    fastly: "https://fastly.com",

    // ========== Social ==========
    twitter: "https://twitter.com",
    x: "https://x.com",
    facebook: "https://facebook.com",
    instagram: "https://instagram.com",
    reddit: "https://reddit.com",
    linkedin: "https://linkedin.com",
    discord: "https://discord.com",
    slack: "https://slack.com",
    twitch: "https://twitch.tv",

    // ========== AI / Dev AI ==========
    openai: "https://platform.openai.com",
    chatgpt: "https://chat.openai.com",
    anthropic: "https://console.anthropic.com",
    claude: "https://claude.ai",
    huggingface: "https://huggingface.co",
    replicate: "https://replicate.com",

    // ========== Dev Tools ==========
    figma: "https://figma.com",
    jira: "https://atlassian.com/software/jira",
    atlassian: "https://id.atlassian.com",
    sentry: "https://sentry.io",
    supabase: "https://supabase.com",
    firebase: "https://firebase.google.com",
    notion: "https://notion.so",

    // ========== Security / Identity ==========
    auth0: "https://auth0.com",
    okta: "https://okta.com",
    "1password": "https://1password.com",
    lastpass: "https://lastpass.com",

    // ========== Crypto / Finance ==========
    paypal: "https://paypal.com",
    coinbase: "https://coinbase.com",
    binance: "https://binance.com",
    kraken: "https://kraken.com",
    bybit: "https://bybit.com",
    kucoin: "https://kucoin.com",
    okx: "https://okx.com",

    // ========== Storage / Productivity ==========
    dropbox: "https://dropbox.com",
    box: "https://box.com",
    "google drive": "https://drive.google.com",

    // ========== Gaming / Entertainment ==========
    steam: "https://store.steampowered.com",
    epicgames: "https://epicgames.com",
    xbox: "https://xbox.com",
    playstation: "https://playstation.com",
    spotify: "https://spotify.com",
    netflix: "https://netflix.com",

    // ========== Commerce ==========
    ebay: "https://ebay.com",
    shopify: "https://shopify.com",
    alibaba: "https://alibaba.com",

    // ========== Misc Dev Infra ==========
    nginx: "https://nginx.com",
    mongodb: "https://mongodb.com",
    redis: "https://redis.io",
    elastic: "https://elastic.co"
};

export function lookupSiteUrl(siteName) {
    if (!siteName) return "";
    return SITE_URL_MAP[siteName.toLowerCase().trim()] ?? "";
}

export function hostOf(url) {
    const raw = url.trim();
    if (!raw) return "";
    try {
        const { hostname } = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
        return hostname.toLowerCase().replace(/^www\./, "");
    } catch {
        return "";
    }
}

// 分组用的键：优先用网站地址的域名，没有地址就用网站名称（能查到映射表时也换成域名，
// 这样 "GitHub" 不填地址和填了 github.com 的会归到一起）。都没有则返回空，不参与分组。
export function siteGroupKey(account) {
    const fromUrl = hostOf(account.siteUrl || "");
    if (fromUrl) return fromUrl;
    const siteName = (account.siteName || "").trim();
    if (!siteName) return "";
    return hostOf(lookupSiteUrl(siteName)) || `name:${siteName.toLowerCase()}`;
}

// 判断某个分组是不是当前网页的网站。
// 有域名时：相同或互为子域名（accounts.google.com ↔ google.com）。
// 只有网站名称时：名称去掉空格后等于域名里的某一段（namecheap ↔ www.namecheap.com）。
export function groupMatchesHost(groupKey, host) {
    if (!groupKey || !host || groupKey === OTHER_GROUP_KEY) return false;
    if (groupKey.startsWith("name:")) {
        const name = groupKey.slice(5).replace(/\s+/g, "");
        return Boolean(name) && host.split(".").includes(name);
    }
    return host === groupKey || host.endsWith(`.${groupKey}`) || groupKey.endsWith(`.${host}`);
}

// 没填网站名称也没填地址的账户都放进这一组（不会和域名或 "name:" 键冲突）
export const OTHER_GROUP_KEY = "*";

// 按网站把账户聚在一起，组的位置取组内第一个账户的位置，组内保持原顺序；
// "其他" 组固定放在最后。
// 返回 [{ key, label, items: [{ account, index }] }]，index 是在 accounts 中的原始下标。
// "其他" 组的 label 为空，由界面按语言显示。
export function groupAccountsBySite(accounts) {
    const byKey = new Map();
    accounts.forEach((account, index) => {
        const key = siteGroupKey(account) || OTHER_GROUP_KEY;
        let group = byKey.get(key);
        if (!group) {
            group = { key, label: "", items: [] };
            byKey.set(key, group);
        }
        group.items.push({ account, index });
        if (!group.label) group.label = (account.siteName || "").trim();
    });
    const groups = [...byKey.values()];
    for (const group of groups) {
        if (group.label || group.key === OTHER_GROUP_KEY) continue;
        group.label = group.key.startsWith("name:") ? group.key.slice(5) : group.key;
    }
    const other = byKey.get(OTHER_GROUP_KEY);
    return other ? [...groups.filter((g) => g !== other), other] : groups;
}
