# Bills and payments: UX and frontend flow

This document describes the **Bills and payments** page as built in the Home Energy portal prototype, so the Jira requirements and the frontend build match.

- Prototype page: `bills.html` (live: https://home-energy-requirement-v2.netlify.app/bills)
- Page logic: `initBills()` in `js/app.js`
- Data layer: `js/bills-data.js` turns the account statement API response into the shapes the page uses (section 10)
- Insight rules: `js/bills-insights.js` (section 10.7)
- Sample response: `data/statement-sample.json` (anonymised)
- Tests: `node --test tests/bills-insights.test.js`
- All screen wording below is copied from the prototype. Text in `[square brackets]` is filled in from data.

---

## 1. Who can use it

| Rule | Behaviour |
|---|---|
| Every signed-in customer | The page is the same for smart meter, not communicating and traditional meter customers. |
| Payment method | The top of the page has two layouts: **Direct Debit** and **Pay on bill** (section 3). |

**Entry points**

- The side menu item **Bills and payments** (desktop) and the same item in the menu sheet (mobile).
- The **Make a payment** link on the Moving out success screen (`moving-out.html`).

---

## 2. Page layout

From top to bottom:

1. **Page title:** Bills and payments.
2. **Supply address picker:** on mobile it sits under the title. On desktop it is in the header. Changing the address opens the **Switch supply address** dialog.
3. **Payment summary card:** the Direct Debit or Pay on bill layout (section 3).
4. **Your energy spend:** up to five insight cards (section 10.7). The whole section is hidden when no card applies.
5. **Tabs:** **Account history** (selected by default) and **Bills**.
6. **The selected tab's panel:** Account history (section 4) or Bills (section 5).

```mermaid
flowchart TD
    A[Customer opens Bills and payments] --> S[Load the account statement]
    S --> B{Payment method}
    B -- Direct Debit --> DD[Direct Debit summary card]
    B -- Pay on bill --> PB[Pay on bill summary card<br/>with Switch to Direct Debit promo]
    DD --> I[Your energy spend<br/>insight cards that apply]
    PB --> I
    I --> T[Tabs]
    T -->|Account history| H[Transaction list<br/>sort, filter, download, load more]
    T -->|Bills| BL[Bill cards<br/>sort, video, download, load more]
```

If the statement can't be loaded, the message "We couldn't load your account history. Please try again later." appears at the bottom of the screen.

---

## 3. Payment summary card

The card has two halves: the **account balance** on the left (on top on mobile) and **Payment details** on the right.

### 3.1 Direct Debit layout (default)

| Element | Content |
|---|---|
| Badge | **Direct Debit active**, with a tick icon |
| Kicker | Account balance |
| Amount | **£[1,234.56]** followed by **in debit** or **in credit**. A zero balance shows **£0.00** on its own |
| Note | You are all set. Your payments are handled automatically. |
| Heading | **Payment details** |
| Fact 1 | Label **Next payment date**, value [15th January 2026] (prototype value, see section 7) |
| Fact 2 | Label **Amount**, value [£150] (prototype value, see section 7) |
| Buttons | **Make a payment** (primary) |

### 3.2 Pay on bill layout

| Element | Content |
|---|---|
| Badge | **Paying on bill**, with an information icon |
| Kicker | Account balance |
| Amount | As the Direct Debit layout |
| Promo | **Switch to Direct Debit**, then: Never worry about payments again. We’ll handle everything automatically. |
| Heading | **Payment details** |
| Fact 1 | Label **Last payment date**, value [9th August 2026] |
| Fact 2 | Label **Amount**, value [£92.11] |
| Buttons | **Make a payment** (primary), **Set up Direct Debit** (secondary) |

**Rules**

- Only one layout shows at a time.
- **Balance:** the `balance` of the newest statement row. Positive is in debit, negative is in credit.
- **Last payment:** the newest **Card** or **Direct debit** row with a credit. If there isn't one, both facts are hidden.
- The statement API doesn't say how the customer pays, so the layout still comes from the web address: `bills.html` shows Direct Debit, and `bills.html?plan=bill` shows Pay on bill. This is controlled by `PAYMENT_METHOD_SOURCE = "prototype"` in `initBills()`. Under the card, a prototype-only line switches between them:
  - Direct Debit: "This is the Direct Debit layout. **Preview pay on bill**"
  - Pay on bill: "Previewing pay on bill. **Back to Direct Debit**"
- In the real build, the layout must come from the customer's payment method, and the prototype line must be removed (section 7).
- **Make a payment** and **Set up Direct Debit** are not built. They show the message "[Button name] isn't part of this demo yet".

---

## 4. Account history tab

### 4.1 Layout

| Element | Content |
|---|---|
| Count | **Showing [10] of [40] transactions** (says "transaction" when there is only 1). Announced to screen readers when it changes |
| Sort button | **Newest first** / **Oldest first** |
| Filter button | **Filter**, with a filter icon. After choosing an option, the button shows the option's name, for example **Payments** |
| Column headings | **Transaction history** and **Balance** |
| Rows | One row per transaction (section 4.2) |
| Empty message | Nothing matches this filter. |
| Load more button | **Load more**, with a double chevron icon |

### 4.2 Transaction row

| Part | Content |
|---|---|
| Date | For example "6th August 2026" |
| Description | For a bill: "We billed you £[92.11]". For a payment: "Card payment of £[92.11] received" or "Direct Debit payment of £[95.84] received". Rows with no agreed wording show **[Wording to be confirmed]** in italics (section 10.5) |
| Warm Home Discount chip | Warm Home Discount rows only: a **Warm Home Discount** chip linking to `site-whd-details.html` |
| Balance | "£[amount] CR" in the credit colour or "£[amount] DR" in the debit colour. Screen readers also hear "in credit" or "in debit". A zero balance shows **£0.00** with no CR or DR |
| Download | Bill rows only: a **Download** button with a download icon |
| Duplicate payment | A duplicate that was refunded shows as one row, "Duplicate payment of £[109.60] refunded", with **Show original payments**. This expands to the original rows (section 10.6) |

### 4.3 Rules

- **Default:** newest first, all transactions, the first **10** shown.
- **Sort:** pressing the button toggles between **Newest first** and **Oldest first**. Transactions on the same date keep their original order.
- **Filter options:** **All**, **Payments** (Card, Direct debit and Warm Home Discount rows) and **Bills** (Invoice rows).
  - Choosing an option closes the menu, returns focus to the Filter button and resets the list to the first 10.
  - Choosing **All** puts the button label back to **Filter**.
  - The menu closes when the customer clicks outside it, presses **Escape** or tabs away.
- **Load more:** shows **all** the remaining transactions at once, not the next 10. The button disappears when everything is showing.
- **Download:** downloads a text file named `HomeEnergy-bill-[invoice number]-[YYYY-MM-DD].txt`, with the date, the description and the balance. A **Download started** message appears.

---

## 5. Bills tab

### 5.1 Layout

| Element | Content |
|---|---|
| Count | **Showing [10] of [18] bills**. Announced to screen readers when it changes |
| Sort button | **Newest first** / **Oldest first** |
| Video card | A thumbnail from the video with a play icon, **Need help understanding your bill?**, and "Watch this short video · [0:35]". Opens the video player (section 5.4) |
| Bill cards | One card per bill (section 5.2) |
| Load more button | **Load more** |

### 5.2 Bill card

| Part | Content |
|---|---|
| Date | For example "6th August 2026" |
| Invoice number | For example "11805771" |
| Download button | **Download bill**, with a download icon |
| Total | £[92.11], in large text. A bill credit shows with a minus sign, for example **-£3.08** |
| Fuel split | An electricity (bolt) icon with "Electricity £[x]", and a gas (flame) icon with "Gas £[y]". **Hidden** while the API doesn't send the split (section 7) |

### 5.3 Rules

- **Default:** newest first, the first **10** bills shown.
- **Sort:** the same toggle as Account history.
- **Load more:** shows all the remaining bills at once.
- **Download bill:** downloads a text file named `HomeEnergy-bill-[invoice number]-[YYYY-MM-DD].txt`, with the date, invoice number and total (plus the electricity and gas amounts once they exist). A **Download started** message appears. The real build should download the actual bill, most likely a PDF.
- There is no filter on the Bills tab.

### 5.4 "Understanding your bill" video

| Element | Content |
|---|---|
| Heading | **Understanding your bill** |
| Close button | A cross in the top corner, read out as "Close video" |
| Video | `assets/video/understanding-your-bill.mp4`: 35 seconds, 1920 × 1080, captions in the video itself, with the browser's own play, pause, volume and full screen controls. Before it plays, it shows the title frame (`assets/video/understanding-your-bill-poster.jpg`). The card thumbnail is a smaller copy of the same frame (`assets/video/understanding-your-bill-thumb.jpg`) |
| Text | A short guide to reading your Home Energy bill. Captions are included. |

**Rules**

- Pressing the video card opens the player over the page and starts the video with sound.
- The player closes with the close button, **Escape**, or a click outside the box. Closing pauses the video, and focus returns to the video card.
- The video length on the card is read from the file, so it updates if the video is replaced.
- Only the video's details (not the whole file) load with the page. The full video loads when the customer presses play.

---

## 6. Behaviour that applies to the whole page

- **Tabs:** a proper tab list.
  - Clicking a tab, or using the **left and right arrow** keys, **Home** or **End**, switches tabs.
  - Only the selected tab is in the keyboard tab order.
  - The panels slide briefly (about 0.2 seconds) in the direction of the tab. The slide is skipped when the customer has asked their device to reduce motion.
- **Sort buttons:** toggle buttons (`aria-pressed`) whose label says the current order.
- **Filter menu:** a menu of radio items (`menuitemradio`). The selected option is marked as checked.
  - Opening the menu moves focus to the selected option. **Down** or **Up** on the Filter button opens the menu on the first or last option.
  - In the menu, **Down** and **Up** move between options (wrapping round), **Home** and **End** jump to the first and last, **Enter** or **Space** chooses, and **Escape** or **Tab** closes.
- **Counts:** a live region, so screen reader users hear the new count after sorting, filtering or loading more.
- **Insight cards:** sit in a polite live region. Dismissing a card moves focus to the next card's dismiss button, or to the selected tab if it was the last card.
- **Messages:** download confirmations, the load error and "isn't part of this demo yet" messages appear briefly at the bottom of the screen and are announced to screen readers.
- **Dark mode:** supported, using the portal's shared colours.
- **Privacy:** the statement row `reference` is never shown on screen or written into downloads, except an all-digit invoice number on an Invoice row.

---

## 7. Data the frontend needs from the backend

The page now uses the account statement API (section 10). One call returns every row, newest first, with `date`, `type`, `reference`, `allocatedReference`, `debitValue`, `creditValue` and `balance`. This covers the balance, the last payment, Account history, the Bills tab and the insight cards.

**Fields still needed**

| Field | Used for | Until then |
|---|---|---|
| Fuel split per bill (electricity and gas amounts) | The fuel split row on each bill card and in the download | The row is hidden |
| Payment method (Direct Debit or pay on bill) | Choosing the summary card layout | The layout comes from the web address (`PAYMENT_METHOD_SOURCE = "prototype"`) |
| Next Direct Debit (date and amount) | Next payment date and Amount on the Direct Debit card | Prototype values (15th January 2026, £150) |
| Due date per bill | Showing when each bill must be paid | Not shown |
| kWh per bill (electricity and gas) | Explaining higher bills by usage rather than by cost alone | The higher bill explainer uses cost and season only |
| `allocatedReference` filled in | Linking each payment, credit or reversal to the bill it settles | Duplicate payments are found by matching amounts and times (section 10.6) |

**Other calls**

| When | Call | Needs back |
|---|---|---|
| Download bill | Get the bill document | The bill file (for example a PDF) |
| Make a payment | Payment journey | Not designed yet |
| Set up Direct Debit | Direct Debit set-up journey | Not designed yet |

If customers can have many years of history, agree whether the backend sends everything at once or in pages, because this changes how **Load more** and the 12-month insights work.

---

## 8. Points to confirm before writing the Jira tickets

1. **Make a payment and Set up Direct Debit:** both show "isn't part of this demo yet". Where should they go, and are those journeys in scope?
2. **Switch to Direct Debit promo:** the promo box itself is not clickable. Should it be, or is the **Set up Direct Debit** button enough?
3. **Load more:** it shows everything at once. Should it load 10 more at a time instead?
4. **Bill downloads:** the prototype downloads a text file. The real build should download the actual bill.
5. **CR and DR:** the balance column uses accounting abbreviations. Would "in credit" and "in debit" be clearer for customers? Screen readers already hear the full words.
6. **Wording for unmapped rows:** content design needs to write the copy for the rows that show **[Wording to be confirmed]** (section 10.5).
7. **Zero balances:** the prototype shows **£0.00** with no CR or DR. Confirm this is right.
8. **Bill credits on the Bills tab:** an Invoice with a credit shows as a bill card with a negative total (-£3.08). Should credits appear on the Bills tab at all?
9. **Insight thresholds:** confirm the numbers in section 10.7 (3 matching months, ±£5, 1.4 times the average, £5 for a very low bill).
10. **Bills tab filter and date ranges:** should customers be able to filter bills by year or date range?

---

## 9. How to see every state in the prototype

| What to see | How |
|---|---|
| Direct Debit layout | Open `bills.html` |
| Pay on bill layout | Open `bills.html?plan=bill`, or press **Preview pay on bill** under the summary card |
| Year on year, last 12 months and winter cards | Open `bills.html` between October and March. The winter card is hidden from April to September |
| Higher bill and meter reading cards | Not reachable with the full sample, because the latest bills are neither high nor follow a very low bill. The tests check them with the sample cut off at 31st January and 28th February 2026 |
| Dismissed cards back again | Close the browser tab and open the page again (dismissal lasts for the session) |
| [Wording to be confirmed] rows | Press **Load more**: 26th January 2026 (Warm Home Discount, with the chip), 6th December 2025 (bill credit), 19th March and 1st April 2025 (Direct Debit returned) |
| Duplicate payment | Press **Load more**, then **Show original payments** on 20th October 2025 |
| Bill credit card | Open the **Bills** tab: 6th December 2025 shows -£3.08 |
| Empty filter message | Not reachable with the sample data, because every filter has results |
| Load error message | Open the page from the file system instead of the local server |
| Download message | Press **Download** on a bill row, or **Download bill** on a bill card |
| "Not part of this demo" message | Press **Make a payment** or **Set up Direct Debit** |
| Understanding your bill video | Open the **Bills** tab and press **Need help understanding your bill?** |

---

## 10. Statement API: mapping and insight rules

### 10.1 Source

- `getStatement()` in `js/bills-data.js` loads `data/statement-sample.json` (`STATEMENT_URL`, with a TODO for the real endpoint).
- The response must have `statusCode` 200 and a `data` array, otherwise the load error appears.
- Money is worked out in whole pence. Amounts show as **£1,234.56**, and dates as **6th August 2026**.

### 10.2 Transactions (Account history)

Each row becomes `{ date, label, kind, text, amount, dir }`, the shape the page already used.

| Field | Rule |
|---|---|
| `date`, `label` | The row date as `YYYY-MM-DD`, and as "6th August 2026" |
| `kind` | `bill` for **Invoice**, otherwise `payment` |
| `text` | Invoice with a debit: "We billed you £[debit]". Card or Direct debit with a credit: "[Card / Direct Debit] payment of £[credit] received". Anything else: **[Wording to be confirmed]** |
| `amount` | The row balance without its sign, with 2 decimals |
| `dir` | `DR` when the balance is above zero, otherwise `CR` |

Optional extras: `inv` (an all-digit invoice number, for the download name), `chip` (`whd` on Warm Home Discount rows), `unmapped` (the rule id from section 10.5) and `group` (section 10.6).

### 10.3 Bills (Bills tab)

Each **Invoice** row becomes `{ date, label, inv, total, elec, gas }`.

| Field | Rule |
|---|---|
| `inv` | The reference, if it is all digits. Otherwise empty |
| `total` | Debit minus credit, so a bill credit is negative |
| `elec`, `gas` | `null` until the API sends the fuel split. The fuel split row is hidden while they are `null` |

### 10.4 Summary card

| Value | Rule |
|---|---|
| Balance | `balance` of the newest row |
| Last payment date and amount | The newest Card or Direct debit row with a credit |

### 10.5 Unmapped rows

All in `UNMAPPED_ROWS` in `js/bills-data.js`. Each shows **[Wording to be confirmed]** until content design agrees the copy.

| Rule id | Row | In the sample |
|---|---|---|
| `bill-credit` | Invoice with a credit value | 6th December 2025, invoice 10238476, £3.08 |
| `card-reversal` | Card row with a debit value | 20th October 2025, £109.60 (shown inside the duplicate payment group) |
| `dd-returned` | Direct debit with reference "DD Returned" | 19th March 2025 and 1st April 2025 |
| `warm-home-discount` | Warm Home Discount | 26th January 2026, £150 |
| `unknown-type` | Any type the page doesn't know (also logged to the browser console) | None |
| `other` | Any other row that doesn't fit the wording above, for example a Card row with no credit | None |

### 10.6 Duplicate payments

- **Rule:** two Card or Direct debit payments of the same amount within 10 minutes of each other, followed by a Card reversal of the same amount within 30 days.
- **Display:** the three rows show as one row, "Duplicate payment of £[amount] refunded", using the date and balance of the latest row.
- **Show original payments** expands the three original rows. They are still counted once in the totals and insights, because the insights read the raw rows.

### 10.7 "Your energy spend" insight cards

Every card has a heading and one short sentence and can be dismissed for the session. A card is hidden entirely when its rule isn't met. Every "last 12 months" window ends at the month of the newest bill. Bill amounts are debit minus credit, added up per month.

| Card | Heading | Shows when | Content |
|---|---|---|---|
| Year on year | Compared with last year | At least **3** of the last 12 months have a bill in the same month a year earlier | "Your bills from [first month] to [last month] were £[x] more / less than the same months last year." A difference within **±£5** says "about the same". Secondary text: "That's [x]% more / less." |
| Last 12 months | Your last 12 months | There is at least one bill in the window | "From [month] to [month]." with **Billed** (net of credits), **Paid** (Card and Direct debit credits, less Card reversals), **Credits** (Warm Home Discount plus bill credits) and **Average bill** (billed divided by the number of months with a bill) |
| Higher bill explainer | Why is this bill higher? | At least 4 bills, the newest is more than **1.4 times** the average of the 3 before it, and at least one reason applies | "Your latest bill of £[x] is more than your recent average of £[y]." **Show possible reasons** expands: "Bills are usually higher in winter." (November to March) and/or "Your previous bill was very low, so this bill may include energy from that period." (previous bill £5 or less) |
| Meter reading nudge | Help keep your bills accurate | In the last 3 months, a bill of **£5 or less** is followed by a bill above the 12-month average | A **Submit a meter reading.** link to `readings.html` |
| Winter heads-up | Winter is on its way | Today is between October and March, and there are bills from last winter (November to March) | "Last winter your bills averaged £[x] a month." |

With the full sample on 3rd December 2026: year on year shows +£151.95 (21.9% more) for March to August 2026, the last 12 months shows £1,770.98 billed, £1,620.98 paid, £153.08 credits and a £147.58 average, and the winter card shows £188.84. The higher bill and meter reading cards are hidden.
