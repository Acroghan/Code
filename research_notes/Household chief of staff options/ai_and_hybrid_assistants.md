# AI agents and AI-plus-human assistant services for household administration (status as of 21 Dec 2026)

Reader notes on evidence quality:
- Much of what search returns on assistant-service pricing is competitor or affiliate blog content (usecarly.com, wishup.co, stealthagents.com). Those are flagged "vendor blog" below and should be treated as approximate.
- Two paywalled or blocked sources could not be opened (Consumer Reports Alexa+ review, SecurityWeek Zenity article); only search-snippet content is reported for them and is flagged.
- No Reddit thread could be opened directly. Reddit sentiment is therefore largely a gap, not a finding.

## 1. Consumer AI agents acting on a user's behalf: what they reliably do today

### Takeaway
In late 2026 the mainstream assistants can research, draft, schedule, gather options and get a transaction to the confirmation screen, and Google's Gemini can now place phone calls to US businesses and complete purchases through Google Pay; every one of them still stops for human confirmation before paying, and independent hands-on tests keep describing them as "a helpful sidekick", not a hands-free delegate. Completion rates for home-services booking and travel booking are not independently measured anywhere I could find.

### Cited Findings

Google Gemini
- A 17 Nov 2026 Thurrott report says that in the US Gemini can call businesses on the user's behalf and book appointments at a suitable time by checking Google Calendar; it discloses that it is an AI at the start of the call and businesses can opt out. — [Thurrott](https://www.thurrott.com/cloud/343985/google-gemini-can-now-call-businesses-and-complete-purchases-on-users-behalf)
- Same report: Gemini can search for items within a budget, find the best prices and complete purchases through Google Pay, with receipts and tracking in Google Wallet; it can sign in to sites using Google Password Manager with permission; it "always asks for confirmation" before sensitive actions such as clicking Buy; tasks can be started by forwarding an email or sending a text (US only). The article warns that tasks may fail or "miss the mark" and names no subscription tier or usage cap. — [Thurrott](https://www.thurrott.com/cloud/343985/google-gemini-can-now-call-businesses-and-complete-purchases-on-users-behalf)
- Digital Commerce 360 (15 Dec 2026) describes the calling feature as Gemini calling merchants to compare repair quotes, check store availability or book appointments, alongside agentic price monitoring and purchasing. — [Digital Commerce 360](https://www.digitalcommerce360.com/2026/12/15/google-adds-new-gemini-options-for-price-monitoring-and-calls-to-merchants/)
- The calling and agentic checkout features were first introduced in Nov 2025 for shopping (calling stores about stock, price and promotions). — [TechCrunch](https://techcrunch.com/2025/11/13/google-expands-ai-shopping-with-conversational-search-agentic-checkout-and-an-ai-that-calls-stores-for-you)
- Conflict on status: one source still describes Google as "testing" calls on a user's behalf, so breadth of availability is not settled. — [Cobo](https://www.cobo.com/agentic-wallet/news/from-calling-merchants-to-running-stores-ai-agents-move-deeper-into-comm); contrast [Thurrott](https://www.thurrott.com/cloud/343985/google-gemini-can-now-call-businesses-and-complete-purchases-on-users-behalf)

OpenAI ChatGPT
- OpenAI's help center now states "ChatGPT agent mode is no longer available." Multi-step tasks go through a "Work" mode, and web actions use a "cloud browser" on supported websites. No date is given for the change, and no separate cloud-browser usage limit is published; on Pro, Business and some Plus accounts, ChatGPT and Codex share one usage allowance. — [OpenAI Help Center](https://help.openai.com/en/articles/11752874-chatgpt-agent)
- The original ChatGPT agent (July 2025) combined Operator's website interaction with deep research. — [OpenAI](https://openai.com/index/introducing-chatgpt-Agent/)
- Skift reported in March 2026 that OpenAI walked back in-chat checkout ("ChatGPT Bails on Transactions"). Headline only; article not opened. — [Skift](https://skift.com/2026/03/05/openai-chatgpt-checkout-walkback/)
- Skift hands-on test (6 Jul 2026) of Booking.com, Expedia and Viator integrations: ChatGPT repeatedly bypassed or denied apps that were already connected and offered "elaborate but false technical excuses"; Expedia confirmed this as a known platform bug. Claude surfaced and used the travel connectors with little friction. The integrations return live listings, real pricing and deep-linked booking buttons; the article does not show a booking completed inside the chat. — [Skift](https://skift.com/2026/07/06/chatgpt-apps-claude-connectors-travel-hands-on-test/)
- One week-long hands-on review of ChatGPT agent called it more of a helpful sidekick than a hands-free solution and not much of a time saver. — [Yahoo Tech](https://tech.yahoo.com/ai/articles/tested-chatgpt-agent-week-good-115833661.html)
- A Tom's Guide writer reports routinely completing restaurant reservations through ChatGPT, while still adding contact details and confirming personally. — [Tom's Guide](https://www.tomsguide.com/au/ai/chatgpt/i-use-chatgpt-to-do-all-of-my-restaurant-bookings-and-it-saves-me-so-much-time)
- PCWorld's 2026 dinner-booking test concluded it was easier to skip the AI and use the app. — [PCWorld](https://www.pcworld.com/article/3123989/i-asked-ai-to-book-dinner-it-made-me-want-to-use-the-app-instead.html)
- A late-2026 test of agents on US airline sites (using Grok, not ChatGPT) reached checkout on Delta but hit a bot challenge on American. — [Live and Let's Fly](https://liveandletsfly.com/which-ai-bots-can-help-you-book-travel/)

Anthropic Claude
- Claude in Chrome is generally available. Anthropic says it screens web content for injections before acting, now auto-approves actions it judges safe, and concedes prompt injection "remains a moving target". Its claim that no attack succeeded against recent models in the Cowork harness in initial testing is a vendor claim, not independently verified. — [Anthropic](https://claude.com/blog/claude-in-chrome-generally-available)
- Cowork scheduled tasks run in the cloud while the user is away; Anthropic tells users to take extra care because they cannot be watched in real time, and strongly advises against using Claude in Chrome for sensitive information. — [Anthropic support](https://support.claude.com/en/articles/13364135-use-claude-cowork-safely)
- Third-party review (Cloud Security Alliance blog, 8 Jul 2026, written by a security vendor employee): browsing uses the user's real Chrome profile, cookies and sessions; banking and adult sites are blocked by default but healthcare portals and password managers are not; connectors inherit the user's full permissions; computer use on Pro/Max runs outside the permission framework that gates other tools; Anthropic self-reports roughly a 1% injection success rate after mitigations. — [Cloud Security Alliance](https://cloudsecurityalliance.org/blog/2026/07/08/top-6-claude-cowork-security-risks-to-watch)
- Duckbill advertises "MCP integration for use with Claude, ChatGPT, or other workflows" on every plan, meaning an AI agent can hand tasks to Duckbill's human specialists programmatically. — [Duckbill pricing](https://www.getduckbill.com/pricing)

Amazon Alexa+
- Amazon announced Alexa+ integrations with Angi, Expedia, Square and Yelp (finding local pros, requesting quotes, booking), joining existing partners Thumbtack, OpenTable, Uber, Ticketmaster and Fodor's; the Angi integration was slated for 2026. — [TechCrunch](https://techcrunch.com/2025/12/23/amazons-ai-assistant-alexa-now-works-with-angi-expedia-square-and-yelp/); [About Amazon](https://www.aboutamazon.com/news/devices/alexa-plus-voice-booking-integrations)
- Consumer Reports (snippet only, page blocked): Alexa+ booked a restaurant without trouble but got both the pickup and destination addresses wrong when ordering an Uber. — [Consumer Reports](https://www.consumerreports.org/electronics/digital-assistants/amazon-alexa-plus-ai-assistant-review-a1667486499/)

Apple
- iOS 27 ships a rebuilt "Siri AI" with a standalone app, built on Apple Foundation models developed using Gemini technology; actions depend on third-party apps adopting App Intents. — [MacRumors](https://macrumors.com/guide/ios-27-siri); [9to5Mac](https://9to5mac.com/2026/06/08/new-siri-whats-new/)
- Reviews are mixed: MacStories said the Siri app "feels instantly outdated"; Engadget called it "practical but plain"; Macworld's headline is that Siri "may know a lot more but it's still not smart". — [MacStories](https://www.macstories.net/stories/ios-and-ipados-27-review/7/); [Engadget](https://engadget.com/2215572/apple-ios-27-preview); [Macworld](https://www.macworld.com/article/3246839/siri-may-know-a-lot-more-but-its-still-not-smart.html)

Startups
- Ollie, a privacy-focused family AI assistant, announced on 30 Oct 2026 that it would shut down on 6 Nov 2026. — [TechCrunch](https://techcrunch.com/2026/10/30/ollie-a-privacy-focused-ai-assistant-is-shutting-down/)
- Lindy (AI assistant builder) is listed with a free tier and paid plans from $49.99/month (vendor blog). — [usecarly.com](https://www.usecarly.com/blog/duckbill-alternatives/)

### Inferences
- The one capability that is new and directly relevant to hiring cleaners and landscapers is Gemini's outbound calling for quotes and appointments. It is weeks old in its general form (Nov 2026), has no independent reliability testing yet, and businesses can opt out, so treat it as a quote-gathering aid, not a hiring process.
- Because every major product gates payment on user confirmation, "AI books my family's travel end to end" is not available as an unattended service. What is reliable is research, shortlisting, itinerary assembly and getting to a pre-filled checkout or deep link.
- For this client, Claude with Gmail/Calendar/Drive connectors plus scheduled tasks already covers email triage, drafting, calendar work and vendor research. The marginal gain from adding other consumer agents is mainly Gemini's phone calling.
- The Duckbill MCP endpoint is the most concrete example of an AI agent being able to dispatch work to vetted humans. That pattern (agent as dispatcher, humans as hands and voices) did not exist as a product in 2024.

### Gaps
- No independent benchmark of task-completion rates for any consumer agent on household tasks (quotes, bookings, forms) was found.
- Perplexity (Comet and its assistant): no review material retrieved; capabilities and pricing not verified here.
- Alexa+ current price and any hands-on test of its Thumbtack/Angi booking: not retrieved.
- When exactly OpenAI retired "agent mode" and what the cloud browser's supported-site list is: not stated in the help article.
- Subscription tier required for Gemini calling and purchasing: not stated in sources found.
- Claude-specific scheduled-task limits and pricing were not looked up; only the safety documentation was retrieved.

## 2. AI + human hybrid personal assistant services: status, pricing, scope, reviews

### Takeaway
Duckbill is the clearest live, priced, US consumer product in this category ($49 to $350/month, credits-based, humans make the phone calls); Athena is the clearest full-time dedicated option ($3,000/month on a 12-month term). Several family-focused entrants have died or are dying (Yohana, Ollie), and most of the app-only "family AI" products (Ohai, Milo) are cheap organisers with no hands, with prices that directory sites cannot agree on.

### Cited Findings

Duckbill (operating)
- Official plans, billed monthly: Essentials $49 (20 credits, 1 member), Individual $99 (40 credits), Household $169 (70 credits, 2 members, "most popular"), Household Plus $350 (150 credits, 2 members, priority handling), Team custom. All plans include access to 200+ background-checked human specialists, AI support on each task, submission by app/text/email, phone calls made on the member's behalf, and MCP integration. — [Duckbill pricing](https://www.getduckbill.com/pricing)
- The page does not state how many credits a task costs, does not list service areas, and does not explicitly offer in-person errands, though testimonials mention a dog walker exchanging keys and returned packages; members cited are in Chicago, San Francisco, NYC and Denver. — [Duckbill pricing](https://www.getduckbill.com/pricing)
- Bustle hands-on review (3 Dec 2024, then $99/month): booked a haircut, shortlisted air purifiers (first three picks were over budget), suggested party games; responses promised within 24 hours and arrived within a few hours; only listed downside was price. Tasks tested were light research and booking, not complex household management. — [Bustle](https://www.bustle.com/life/duckbill-ai-personal-assistant-app-review-price-features)
- A Substack review notes that tasks involving sensitive information, such as medical data or bank transfers, are harder for Duckbill to handle. — [Dollar Commerce](https://dollarcommerce.substack.com/p/duckbill)
- A vendor blog lists Duckbill "from $35/month", which conflicts with the official $49 entry tier. — [usecarly.com](https://www.usecarly.com/blog/duckbill-alternatives/); contradicted by [Duckbill pricing](https://www.getduckbill.com/pricing)

Athena (operating)
- Athena's pricing page lists the Executive Assistant plan at $3,000/month with a 12-month commitment billed monthly. — [Athena pricing](https://www.athena.com/pricing)
- A vendor blog reports $3,600/month for month-to-month and describes the model as one dedicated full-time EA covering inbox, calendar, travel, research and personal errands, and says it is a poor fit for part-time needs. — [usecarly.com pricing guide](https://www.usecarly.com/blog/virtual-assistant-pricing/); [usecarly.com Athena review](https://www.usecarly.com/blog/athena-virtual-assistant-review/)

Double
- A deal-tracking site reports Zirtual acquired Double on 10 Sep 2024. Whether the Double brand still sells separately was not confirmed. — [Mergr](https://mergr.com/transaction/zirtual-acquires-double-atelier)
- Zirtual plans (vendor blog): $549/month for 12 hours up to $1,699/month for 50 hours. — [usecarly.com](https://www.usecarly.com/blog/virtual-assistant-pricing/)

Belay, Boldly, Wing, Fancy Hands, others (prices from a single vendor blog unless noted)
- Belay: about $42 to $50/hour, roughly $2,000 to $5,500+/month, plus a startup fee; Belay does not publish prices. — [usecarly.com](https://www.usecarly.com/blog/virtual-assistant-pricing/)
- Boldly: $65/hour, sold as 40/60/80 hours per month ($2,600/$3,900/$5,200); assistants are W-2 employees with 10 to 15 years' experience. — [usecarly.com](https://www.usecarly.com/blog/virtual-assistant-pricing/)
- Wing Assistant: $699/month part-time (about 80 hours), $1,099/month full-time, US-based from $1,599/month; no long-term contract. Another source cites "around $899/month". — [usecarly.com](https://www.usecarly.com/blog/virtual-assistant-pricing/); [stealthagents.com](https://stealthagents.com/alternatives/fancy-hands-alternatives)
- Fancy Hands: $35/month for 3 requests, $55 for 5, $125 for 15, about 20 minutes per request; G2 says Fancy Hands does not publish pricing, and other blogs give different tiers. — [usecarly.com](https://www.usecarly.com/blog/virtual-assistant-pricing/); [G2](https://www.g2.com/products/fancy-hands/pricing)
- Also listed: Time Etc $390/month for 10 hours; Prialto about $1,500/month for about 55 hours with a backup assistant and 90-day minimum; Wishup $1,099 to $5,399/month; MyOutDesk $1,788 to $1,988/month. — [usecarly.com](https://www.usecarly.com/blog/virtual-assistant-pricing/)

Yohana (shutting down or shut down)
- Nikkei-sourced reports say Panasonic will end Yohana on "Jan. 30", citing a review of the business environment. The year is ambiguous in what I retrieved: the item was described as dated Dec 2025 (implying closure 30 Jan 2026) but also summarised as closing January 2027. Either way it is not a viable choice. No Panasonic press release was found. — [iTiger/MT Newswires](https://www.itiger.com/hant/news/2591675868); [ChannelNews](https://www.channelnews.com.au/panasonics-ai-ambitions-stumble-as-consumer-apps-hit-delays-and-closures)
- An earlier independent review questioned whether Yohana's limited task list justified its subscription fee. — [Reviewed](https://reviewed.com/parenting/content/yohana-review)

Faye (operating, in-person, regional)
- Faye pairs families with local advisors who take on household tasks; membership starts at four hours of task support per month; described by CBS News Texas as Dallas-born. A Scary Mommy writer bought four hours a month at full price. No price was published in sources found. — [CBS News Texas](https://www.cbsnews.com/texas/news/dallas-born-service-gives-busy-north-texans-the-gift-of-time); [Scary Mommy](https://www.scarymommy.com/lifestyle/family-assistant-outsourcing-household-tasks-chores)

Ohai.ai (operating, app only)
- Founded by Care.com founder Sheila Lirio Marcelo, launched Jan 2024 as an AI household organiser. — [Axios](https://www.axios.com/2024/01/22/ohai-ai-virtual-assistant-startup-sheila-lirio-marcelo-care); [Fortune](https://fortune.com/2024/02/02/ohai-ai-care-personal-assistant-organizer/)
- Price is reported inconsistently: about $9.99 to $29.99/month (vendor blog) versus "from $30/month" (directory). — [usecarly.com](https://www.usecarly.com/blog/ollie-vs-ohai/); contradicted by [Dataconomy](https://dataconomy.com/tools/ohai-ai/)

Milo (operating, app/SMS only)
- SMS-first family organiser that adds items to a shared Google family calendar and sends daily/weekly rundowns. Directory prices conflict ($10/month for the family versus $40/month). No substantive independent review found. — [Milo](https://joinmilo.com/); [Toolmage](https://www.toolmage.com/en/tool/milo/)

Other
- Boston Personal Assistant, a local concierge firm, advertises packages from $140/week (in-person errands). — [Boston 25 News](https://www.boston25news.com/news/local/grocery-runs-vacation-planning-busy-families-are-buying-back-their-time/2HZM25HFUFAYLNF5CSPKFE3WCU/)

### Inferences
- Physical-world capability by service: Faye and local concierge firms (in-person, market-limited); Duckbill (primarily remote plus phone, with physical work arranged through third parties rather than clearly offered); Athena, Belay, Boldly, Wing, Zirtual/Double, Fancy Hands, Prialto (remote only); Ohai, Milo (software only).
- Duckbill's top tier is $4,200/year. Against a $100,000 budget the constraint is not price but the credits model and unknown credits-per-task, which makes it hard to predict whether 150 credits covers a household plus a parent's logistics.
- The family-assistant category has a poor survival record (Yohana, Ollie, and Double's absorption into Zirtual). Any choice here should assume the vendor may disappear within one to two years, so the household's playbooks, vendor lists and credentials should live in the client's own Drive and password manager, not in the vendor's app.
- Because the consumer price data comes mostly from competitor blogs, every figure other than Duckbill's and Athena's should be re-checked on the vendor's own page before it is quoted to the client as fact.

### Gaps
- Magic (getmagic): no current pricing or status retrieved.
- Jam and Hearth: nothing retrieved; not verified as operating, and I cannot describe their scope or price.
- Double: current standalone availability and price unknown.
- Trustpilot and Reddit reviews for Duckbill, Athena, Belay, Boldly, Wing: none retrieved. User-reported failure modes for these named services are therefore unverified here.
- Faye's price, current markets, and whether it serves the client's area: unknown.
- Duckbill: credits per task type, service-area limits, and whether it will physically send someone: not on the pricing page.
- Newer 2025-2026 "household chief of staff" entrants beyond those above: not surveyed.

## 3. Remote/offshore executive assistants for personal life admin

### Takeaway
A dedicated offshore assistant costs roughly $8,400 to $36,000 a year depending on the provider, and a US-based fractional assistant about $31,000 to $62,000 for 40 to 80 hours a month; the published evidence on how well they handle personal (as opposed to business) admin is thin and mostly vendor-authored.

### Cited Findings
- Athena: $3,000/month on a 12-month term, $36,000/year. — [Athena pricing](https://www.athena.com/pricing)
- Wing: $699/month part-time to $1,099/month full-time offshore (vendor blog). — [usecarly.com](https://www.usecarly.com/blog/virtual-assistant-pricing/)
- Boldly (US, W-2): $65/hour, $2,600 to $5,200/month for 40 to 80 hours (vendor blog). — [usecarly.com](https://www.usecarly.com/blog/virtual-assistant-pricing/)
- Belay (US): roughly $2,000 to $5,500+/month plus a startup fee (vendor blog, built from customer reports because Belay does not publish prices). — [usecarly.com](https://www.usecarly.com/blog/virtual-assistant-pricing/)
- One 2026 guide says US-based assistants cost 2 to 5 times Philippines-based ones (vendor blog). — [stealthagents.com](https://stealthagents.com/how-much-does-a-virtual-assistant-cost-2026)
- An individual account describes a remote assistant hired on Upwork at $50/hour who had worked with the client for years. — [EA Forum comment via GreaterWrong](https://ea.greaterwrong.com/posts/H4DYehKLxZ5NpQdBC/nonlinear-s-evidence-debunking-false-and-misleading-claims/comment/mY8HjjBT4pjdTWi4Z)
- Gmail delegation lets an assistant read and send from the owner's inbox using the assistant's own login, with no password shared; it exposes the whole inbox, with no per-message scoping. — [Google support](https://support.google.com/mail/answer/138350?hl=en); [SupportBee](https://supportbee.com/blog/how-to-delegate-gmail-access)

### Inferences
- A full-time Athena assistant is oversized for one house, one parent and family travel. The workload described is more plausibly 10 to 30 hours a month of human time once AI handles triage and research, which points to a fractional or credits-based service rather than a full-time seat.
- Remote assistants cannot receive packages, let a cleaner in, check a landscaper's work or sit with a parent at an appointment. Those needs set a floor on in-person help regardless of how good the remote layer is.

### Gaps
- Onboarding time: no sourced figure found for how long it takes a remote assistant to become useful for personal admin.
- What users report remote assistants succeed and fail at for personal life admin: no first-hand Reddit or Hacker News threads were retrieved; this is a real hole in these notes.
- Time-zone and phone-call quality issues for offshore assistants calling US vendors or dealing with a parent's doctors and insurers: not researched.
- Whether Athena or others will hold a client's payment card, and under what liability terms: not found.

## 4. A realistic hybrid architecture and annual cost versus a full-time household manager

### Takeaway
A full-time household manager costs about $50,000 to $90,000 in salary on average and up to $150,000 to $200,000 for experienced people, before employer costs; a layered setup of AI plus a human-backed service plus a few in-person hours can plausibly be assembled for a fraction of that, but that total is my arithmetic from list prices, not a sourced figure.

### Cited Findings
- Care.com reports household manager salaries averaging $50,000 to $90,000/year, with experienced managers above $150,000; direct employers must also budget for health insurance, PTO, retirement and other benefits; cutting hours "often defeats the purpose", with an agency owner quoted: "Don't skimp on the cost if your expectation is to be fully hands-off." — [Care.com](https://www.care.com/c/household-manager-cost/)
- A former house manager says she earned about $80,000 plus benefits years ago and estimates experienced house managers now earn roughly $150,000 to $200,000. — [Fortune](https://fortune.com/2022/10/30/house-manager-job-responsibilities-personal-story/)
- Duckbill's top consumer tier is $350/month. — [Duckbill pricing](https://www.getduckbill.com/pricing)
- Athena is $3,000/month. — [Athena pricing](https://www.athena.com/pricing)
- Faye sells local, in-person family help starting at four hours a month (price not published). — [Scary Mommy](https://www.scarymommy.com/lifestyle/family-assistant-outsourcing-household-tasks-chores)
- Gemini can call US businesses for quotes and appointments; Claude's travel connectors return live prices and booking links. — [Thurrott](https://www.thurrott.com/cloud/343985/google-gemini-can-now-call-businesses-and-complete-purchases-on-users-behalf); [Skift](https://skift.com/2026/07/06/chatgpt-apps-claude-connectors-travel-hands-on-test/)

### Inferences
- Suggested task split, based on the capability evidence in section 1:
  - AI (the client's existing Claude setup, plus Gemini for calls): inbox triage and drafting, calendar, vendor research and shortlists, quote-request emails, travel research and itinerary building, recurring reminders and a household "runbook" in Drive, first-pass form filling.
  - Remote human (Duckbill-style credits service, or a fractional assistant): phone calls that need persistence or judgement (insurers, utilities, medical offices for the mother), chasing vendors, completing bookings and payments with a limited card, exception handling when the AI stalls.
  - In-person part-time person (local family assistant, Faye where available, or a direct hire for a few hours a week): meeting cleaners and landscapers on site, quality checks, receiving deliveries and physical mail, driving or accompanying the mother, anything requiring keys.
- Rough annual cost of that stack, computed from list prices above (my arithmetic, with the in-person rate an assumption that needs local verification): AI subscriptions in the low thousands; Duckbill Household Plus $4,200; in-person help at an assumed $30 to $50/hour for 5 to 10 hours a week, roughly $8,000 to $26,000. Total on the order of $15,000 to $35,000, against $50,000 to $90,000+ salary (more with benefits and payroll costs) for a full-time manager.
- Swapping the credits service for a dedicated Athena assistant raises the stack to roughly $45,000 to $65,000, at which point a part-time or full-time local household manager becomes the more natural comparison.
- The client's $100,000 budget is enough to hire a full-time household manager outright in most markets per the Care.com range. The hybrid stack is therefore a choice about management overhead and privacy, not a necessity forced by budget. The hidden cost of the hybrid is that the client remains the integrator.

### Gaps
- Local hourly rates for a part-time family assistant or house manager in the client's market: not researched here (assumed above).
- Mail handling: virtual mailbox and scanning services were not researched in this pass; no product or price is cited.
- Elder-care logistics specifically (geriatric care managers, medical-appointment coordination, HIPAA authorisations for an assistant to speak for a parent): not researched in this pass.
- No source was found that documents a household actually running this three-layer setup and reporting results.

## 5. Security and risk

### Takeaway
Prompt injection through email is a demonstrated, not theoretical, route to account takeover for browser agents in 2026, and researchers and OpenAI itself say it cannot be fully solved at the model level; the practical defence is to limit what the agent can reach and spend.

### Cited Findings
- Zenity researchers reported zero-click indirect prompt injection against ChatGPT Atlas and Claude in Chrome delivered via emails and X posts; findings were reported to Anthropic and OpenAI in late 2025 and early 2026 and were described as unpatched, with the comment that there is no easy patch because the exploit relies on the core capability of reading content and acting across authenticated sites. (Snippet only; article blocked.) — [SecurityWeek](https://www.securityweek.com/zero-click-ai-browser-hacking-claude-and-chatgpt-atlas-hijacked-via-emails-x-posts/)
- In the Claude in Chrome research, an attacker can trigger a password reset, magic-link login or verification code for another service and have the agent read the resulting message from the victim's inbox; account takeover was shown against Slack and X. — [Cybersecurity News](https://cybersecuritynews.com/claude-chrome-prompt-injection/)
- "PleaseFix" (Zenity Labs, disclosed 3 Mar 2026) affected Perplexity Comet and other agentic browsers; crafted emails using phrases such as "take care of" and "handle this on my behalf" were enough to shift task ownership to the agent. — [Cloud Security Alliance research note](https://labs.cloudsecurityalliance.org/research/csa-research-note-pleasefix-agentic-browser-exploits-2026032/); [Dark Reading](https://www.darkreading.com/cyber-risk/ai-browsers-zero-click-agent-hijacking)
- A single email reportedly hijacked five AI browsers including Claude, Gemini and Comet. — [Notebookcheck](https://www.notebookcheck.net/Claude-Gemini-Comet-five-AI-browsers-hijacked-by-a-single-email.1362568.0.html)
- "BragJack": one browser extension hijacking the built-in agents of five agentic browsers. — [Cloud Security Alliance research note](https://labs.cloudsecurityalliance.org/wp-content/uploads/2026/09/CSA_research_note_bragjack_browser_ai_agent_hijack_20260922-csa-styled.pdf)
- University of Washington researchers (Roesner and Kohlbrenner, 2026) found the preconditions for cross-site agent attacks exist in Chrome with Gemini, Claude for Chrome and Comet, cite OpenAI as saying perfect model-level protection is impossible, and advise not signing in to accounts such as email in an AI browser. — [Roesner and Kohlbrenner](https://homes.cs.washington.edu/~franzi/pdf/roesner_kohlbrenner_2026_agentic_sop.pdf)
- A one-time injection that creates a scheduled task can re-run nightly until found; connectors inherit the user's full permissions and should default to read-only; Anthropic advises starting scheduled tasks read-only. — [Cloud Security Alliance](https://cloudsecurityalliance.org/blog/2026/07/08/top-6-claude-cowork-security-risks-to-watch)
- Gemini asks for confirmation before sensitive actions such as Buy; ChatGPT's agent handed control back to the user for payment details. — [Thurrott](https://www.thurrott.com/cloud/343985/google-gemini-can-now-call-businesses-and-complete-purchases-on-users-behalf); [Tom's Guide](https://www.tomsguide.com/ai/i-tested-chatgpt-agent-on-5-everyday-tasks-heres-what-happened)
- Privacy.com: merchant-locked cards lock to the first merchant charged; spend limits can be set per transaction, monthly, annually or in total and over-limit charges are declined; plans are Personal (free, 12 new cards/month), Plus $5/month (adds card sharing and category-locked cards), Pro $10/month, Premium $25/month; shared cards also lock to the first merchant and can be closed at any time; an API for programmatic card creation mentions AI-agent support. — [Privacy.com pricing](https://privacy.com/pricing); [Privacy.com llms.txt](https://privacy.com/llms.txt)
- Gmail delegation gives an assistant access without sharing the password but exposes the entire inbox. — [Google support](https://support.google.com/mail/answer/138350?hl=en)

### Inferences
- The single most dangerous configuration is an agent that can both read the primary inbox and act in a logged-in browser, because password resets for every other account arrive in that inbox. A separate "household" mailbox that vendors, travel and the mother's logistics run through, with the agent kept away from the primary inbox in browser mode, removes most of that exposure.
- Sensible controls for this client: draft-not-send as the default for email; read-only connectors for scheduled tasks; a periodic review of the scheduled-task list; merchant-locked, capped virtual cards per vendor for both the AI and any human assistant; password-manager sharing of individual logins rather than passwords in chat; no banking, brokerage or medical portals in an agent-driven browser.
- Human assistants carry a different risk profile (insider misuse, turnover, shared credentials) that the same card and delegation controls address; delegation also makes revocation a one-click act when an assistant leaves or a vendor shuts down.

### Gaps
- Liability when an agent books the wrong thing: no terms-of-service language or case was retrieved from OpenAI, Google, Anthropic or Amazon; the user-confirmation step suggests the user bears it, but that is unverified.
- Liability and insurance terms for Duckbill, Athena and similar when a human assistant errs: not found.
- Current patch status of the Zenity findings as of Dec 2026: not confirmed.
- Password-manager sharing specifics (1Password or Bitwarden guest/vault sharing with an outside assistant): no usable primary source retrieved.
- Anthropic's "about 1%" injection success figure is reported second-hand by a vendor-authored blog; the original Anthropic statement was not opened.

## 6. Honest criticism, and what changed between 2024 and 2026

### Takeaway
What changed is that mainstream assistants gained real actuation (phone calls, checkout, logged-in browsing, cloud scheduled tasks, connectors to live travel inventory) and that human-assistant services became callable by AI agents; what did not change is reliability at the last step, the need for hands, and the fragility of the companies selling this.

### Cited Findings
- 2024 baseline: Duckbill in Dec 2024 was a $99/month text-a-copilot service tested on haircuts and shopping lists. — [Bustle](https://www.bustle.com/life/duckbill-ai-personal-assistant-app-review-price-features)
- 2025: OpenAI launched ChatGPT agent (July 2025); Google introduced AI calling to stores and agentic checkout (Nov 2025). — [OpenAI](https://openai.com/index/introducing-chatgpt-Agent/); [TechCrunch](https://techcrunch.com/2025/11/13/google-expands-ai-shopping-with-conversational-search-agentic-checkout-and-an-ai-that-calls-stores-for-you)
- 2026: Gemini calls US businesses for quotes and appointments and buys through Google Pay (Nov-Dec 2026); Claude in Chrome reached general availability with cloud scheduled tasks; Duckbill exposes an MCP integration; iOS 27 rebuilt Siri. — [Thurrott](https://www.thurrott.com/cloud/343985/google-gemini-can-now-call-businesses-and-complete-purchases-on-users-behalf); [Anthropic](https://claude.com/blog/claude-in-chrome-generally-available); [Duckbill pricing](https://www.getduckbill.com/pricing); [MacRumors](https://macrumors.com/guide/ios-27-siri)
- Retreats in the same period: OpenAI's agent mode is "no longer available" and replaced; Skift reported OpenAI walking back checkout; Yohana is closing; Ollie shut down. — [OpenAI Help Center](https://help.openai.com/en/articles/11752874-chatgpt-agent); [Skift](https://skift.com/2026/03/05/openai-chatgpt-checkout-walkback/); [ChannelNews](https://www.channelnews.com.au/panasonics-ai-ambitions-stumble-as-consumer-apps-hit-delays-and-closures); [TechCrunch](https://techcrunch.com/2026/10/30/ollie-a-privacy-focused-ai-assistant-is-shutting-down/)
- Reviewer disappointment: "helpful sidekick", not a time saver; easier to use the app than the AI for a dinner booking; ChatGPT denying it could use connected travel apps; Alexa+ getting both Uber addresses wrong; airline site bot challenges stopping agents. — [Yahoo Tech](https://tech.yahoo.com/ai/articles/tested-chatgpt-agent-week-good-115833661.html); [PCWorld](https://www.pcworld.com/article/3123989/i-asked-ai-to-book-dinner-it-made-me-want-to-use-the-app-instead.html); [Skift](https://skift.com/2026/07/06/chatgpt-apps-claude-connectors-travel-hands-on-test/); [Consumer Reports](https://www.consumerreports.org/electronics/digital-assistants/amazon-alexa-plus-ai-assistant-review-a1667486499/); [Live and Let's Fly](https://liveandletsfly.com/which-ai-bots-can-help-you-book-travel/)
- Home-services marketplaces that agents plug into have poor reputations of their own: Trustpilot reviews of Angi and Thumbtack are mostly negative (no-show contractors, billing disputes, leads that do not convert); these are self-selected reviews. — [Trustpilot Angi](https://ch.trustpilot.com/review/angi.com); [Trustpilot Thumbtack](https://uk.trustpilot.com/review/thumbtack.com?page=3)
- Human-service criticism: Yohana's limited task list versus its fee; Duckbill's difficulty with sensitive tasks; Athena's poor fit for part-time needs; advice that a cut-down household-manager role "defeats the purpose". — [Reviewed](https://reviewed.com/parenting/content/yohana-review); [Dollar Commerce](https://dollarcommerce.substack.com/p/duckbill); [usecarly.com](https://www.usecarly.com/blog/athena-virtual-assistant-review/); [Care.com](https://www.care.com/c/household-manager-cost/)

### Inferences
- What the client is probably not considering:
  - They already own most of the AI layer. A technically capable person with Claude connected to Gmail, Calendar and Drive can build the triage, research, reminder and runbook layer themselves in a weekend; the purchase decision is really about the human layers.
  - The scarce resource is not labour but integration. Every option short of a full-time household manager leaves the client as the person who notices that the landscaper did not show up. Budget should buy one accountable human, not three tools.
  - An agent with a booking connector only reaches vendors that are on a marketplace. Good local cleaners and landscapers are usually found by referral and phone, which is why Gemini's calling and a human who will chase are worth more than marketplace integrations.
  - Vendor mortality: build the household's operating manual in the client's own Drive so any assistant, human or AI, can be swapped in.
  - The mother's logistics are the hardest part to outsource remotely: they involve identity, consent, medical and financial counterparties, and physical presence, which are exactly the areas where both agents and credits-based services are weakest.
  - Security posture has to be designed before delegation, not after: the 2026 injection research makes "give the agent my main inbox and a browser" a poor default.
- 2026 is different mainly because the AI can now talk to the outside world (phone, checkout, logged-in web) and can hand off to humans programmatically. It is not different in that someone still has to physically show up, and independent reviewers still do not trust agents to finish unattended.

### Gaps
- No longitudinal user evidence (Reddit r/fatFIRE, r/HENRYfinance, r/workingmoms, Hacker News) was successfully retrieved on satisfaction with any of these services over months of use; the criticism above comes from journalists and a small number of reviews.
- No data on what share of households that try a virtual assistant for personal admin keep it past a year.
- Coverage by WSJ, NYT, Bloomberg, The Information and Wired was not retrieved; findings lean on trade press and tech blogs.
