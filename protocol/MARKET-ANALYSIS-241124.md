# wen-crypto.com languages and markets: where the technology fits and where it conflicts

Date: 24.11.2026. Analysis first; nothing has been removed yet. This is a review of open sources, not a legal opinion.

## Main conclusion

Conflict depends not on the language but on the layer of activity.

1. **Information and education.** The site explains history, technology and address checks, with no prices and no sales. Such content is banned almost nowhere.
2. **Holding and trading.** Allowed in most of our markets, often with exchange licensing.
3. **Paying for goods with crypto.** This is the main layer of conflict, and it concerns our tools: Wen Counter, the WooCommerce plugin and the skill. Several countries directly ban paying for goods with crypto, even where holding it is legal.

So removing a language makes sense where the problem is the market itself (sanctions). Where only payments are restricted, it is better to keep the language and add a regional note next to the "Free tools" block.

## Scale

- 🟢 open or regulated: information, holding and trading within the law
- 🟡 holding and trading allowed, but paying for goods with crypto is banned or restricted
- 🔴 transactions banned or sanctions risk

## Languages and their main markets

| Language | Main markets | Status | In short |
|---|---|---|---|
| ar (kept) | UAE; also Egypt, Kuwait, Bahrain, Saudi Arabia | 🟢/🟡 | UAE: a regulated hub (VARA, UAE central bank). From September 2026, retail payments only in licensed dirham tokens. Kuwait bans virtual assets, Bahrain licenses them. |
| fa | Iran; also Afghanistan, Tajikistan, diaspora | 🔴 | 2026 US sanctions on Iran's crypto sector: central bank wallets, the largest exchanges Nobitex, Wallex, Bitpin, Ramzinex. The Treasury widened its power to sanction any participant in Iran's crypto sector. |
| ur | Pakistan; also India | 🟢 | Virtual Assets Act 2026: PVARA became a permanent regulator and licenses. Services for Pakistani users need PVARA authorisation. In summer 2026 a religious scholar spoke against crypto payments. |
| zh (simplified) | China (mainland); also Singapore, Malaysia | 🔴 mainland / 🟢 others | Mainland: crypto business banned since 2021. In February 2026 the ban was extended to yuan stablecoins and tokenisation of real-world assets. |
| hi, mr, te, ta, gu, pa | India; ta also Sri Lanka and Singapore | 🟡 | Holding is legal; crypto is not legal tender. 30% tax and 1% TDS, mandatory FIU-IND registration. No dedicated law. |
| bn | Bangladesh; also West Bengal (India) | 🔴 Bangladesh / 🟡 India | Bangladesh Bank: virtual-asset transactions are not permitted; the regulator is against them. |
| id, jv | Indonesia | 🟡 | Trading is legal under OJK supervision (a 2026 law tightened control). Paying with crypto is banned; Bank Indonesia enforces this. |
| vi | Vietnam | 🟡 | Crypto recognised by law from 01.01.2026. A strict five-year pilot is under way (Resolution 05/2025); crypto is not a means of payment. |
| tr | Turkey | 🟡 | Trading is legal and licensed. The 2021 central bank ban on crypto payments still applies as of November 2026. |
| th | Thailand | 🟡 | Paying for goods with crypto banned since April 2022. |
| ha | Nigeria | 🟢 | The ISA 2025 law made the SEC the digital-asset regulator. |
| sw | Kenya, Tanzania | 🟢 | The VASP Act took effect in November 2025, regulations adopted July 2026, licences mandatory from 04.11.2026. |
| tl | Philippines | 🟢 | Licensing of crypto providers (BSP, SEC). From earlier knowledge; not rechecked this time. |
| ja | Japan | 🟢 | FSA licensing. |
| ko | Korea | 🟢 | Licensing and a user-protection law. |
| es, pt, fr, de, it, pl | EU (MiCA), Latin America, Brazil, Africa | 🟢 | MiCA in the EU. Brazil regulates through its central bank. Some African countries have their own rules. |

## Recommendations

1. **Remove fa (Persian).** It is the only language whose main market is under strict and widening sanctions specifically in the crypto sector. Our payment tools next to it create reputational and sanctions risk.
2. **ur (Urdu): the owner decides.** According to 2026 data, Pakistan does not ban but has legalised and regulates crypto, so there is no market conflict. Removing it because of the Arabic script is acceptable but not required by the data.
3. **Keep ar (Arabic)**, as decided: the UAE is the region's main regulated market.
4. **Do not remove languages because of payment restrictions** (tr, th, id, jv, vi, the Hindi group, bn). Instead:
   - add a short regional note in every language next to the "Free tools" block: "In some countries paying for goods with crypto assets is banned or requires a licence (for example Turkey, Thailand, Indonesia, mainland China, Bangladesh). Check local rules before using Wen Counter.";
   - add a step to the wen-counter-shop skill: before setup, ask the shop's country and warn if crypto payments are banned there.
5. **Free slot (the 30th).** zh-Hant (Traditional Chinese) fits best: Hong Kong licenses stablecoins (first licences from 10.04.2026), Taiwan is open. This gives the Chinese-speaking audience a version for regulated markets.

## Count with recommendations 1 + 2 (remove fa and ur)

en + 25 languages + Wen Loop = 27. With zh-Hant: 28.

## Sources

The Block, Dawn, CryptoSlate (Pakistan); Dhaka Tribune, The Business Standard (Bangladesh); Baker McKenzie, Watson Farley & Williams, Conventus Law (Vietnam); Chambers 2026, CryptoSlate (Turkey); US Treasury, TRM Labs, Decrypt (Iran); The Block, Decrypt, East Asia Forum (China and Hong Kong); DLA Piper, Chambers, Amina (UAE and the Gulf); DFDL (Indonesia); PYMNTS, The Thaiger (Thailand); Standard Media, Afriwise, Bowmans (Kenya); TechCabal (Nigeria); CryptoSlate, Cyril Amarchand, Analytics Insight (India).
