/* Generates the trading/investing glossary: one page per term (DefinedTerm
   schema) + an A-Z hub. Classic programmatic SEO.
   Run: node tools/gen-glossary.cjs  (from repo root). */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const PUB = path.join(ROOT, "public");
const OUT = path.join(PUB, "glossary");
const ORIGIN = "https://simraven.com";

function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function ld(o) { return JSON.stringify(o).replace(/</g, "\\u003c"); }
function slug(t) { return t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

const CATS = {
  basics: "Basics", orders: "Orders & execution", technical: "Technical analysis",
  fundamental: "Fundamentals", risk: "Risk & psychology", instruments: "Instruments",
  market: "Market structure", options: "Options", crypto: "Crypto", portfolio: "Portfolio & strategy"
};

// term: t=term, c=category, d=one-line definition, m=context
const T = [
  // basics
  { t: "Asset", c: "basics", d: "Anything you own that has financial value and can be bought or sold, such as a stock, bond or unit of crypto.", m: "Investing is the act of putting money into assets in the hope they grow in value or pay income over time." },
  { t: "Security", c: "basics", d: "A tradable financial asset such as a stock, bond or fund.", m: "The word covers most things you can buy through a broker. Stocks are equity securities; bonds are debt securities." },
  { t: "Stock", c: "basics", d: "A share of ownership in a company.", m: "Owning a stock makes you a part-owner, entitled to a slice of the company's future profits and growth - and exposed to its losses." },
  { t: "Share", c: "basics", d: "A single unit of a company's stock.", m: "If a company has issued a million shares and you own one, you own one-millionth of it." },
  { t: "Dividend", c: "basics", d: "A cash payment a company makes to shareholders out of its profits.", m: "Dividends are usually paid quarterly. Not all companies pay them - many reinvest profits for growth instead." },
  { t: "Portfolio", c: "basics", d: "The full collection of investments a person or fund holds.", m: "How a portfolio is built - the mix of assets and their weights - drives most of its risk and return over time." },
  { t: "Diversification", c: "basics", d: "Spreading money across many investments so no single one can sink the whole portfolio.", m: "It is the rare free lunch in investing: it can lower risk without necessarily lowering expected return." },
  { t: "Capital gain", c: "basics", d: "The profit made when you sell an asset for more than you paid for it.", m: "A gain is only 'realised' once you sell. Until then it is an unrealised, on-paper gain that can still disappear." },
  { t: "Capital loss", c: "basics", d: "The loss made when you sell an asset for less than you paid.", m: "Like gains, a loss is only realised on sale. Holding a position underwater is an unrealised loss." },
  { t: "Cost basis", c: "basics", d: "The original price you paid for an investment, used to work out gain or loss.", m: "Your profit on a sale is the sale price minus the cost basis, including any fees." },
  { t: "Return", c: "basics", d: "The gain or loss on an investment, usually shown as a percentage of what you put in.", m: "A $100 investment worth $110 has a 10% return. Returns can be negative." },
  { t: "Total return", c: "basics", d: "An investment's full return including both price change and any income like dividends.", m: "Judging a dividend-paying stock on price alone understates its total return." },
  { t: "Yield", c: "basics", d: "The income an investment pays, as a percentage of its price.", m: "A stock paying $2 a year at a $50 price has a 4% dividend yield. Bond yields work similarly." },
  { t: "Compound interest", c: "basics", d: "Earning returns on your past returns, not just your original investment.", m: "Compounding does most of its work late, which is why starting early matters more than starting big." },
  { t: "Liquidity", c: "basics", d: "How quickly an asset can be bought or sold without moving its price much.", m: "Large-company stocks are highly liquid; a tiny stock or an obscure token may be hard to exit at a fair price." },
  { t: "Volatility", c: "basics", d: "How much and how fast an asset's price moves up and down.", m: "High volatility means bigger swings in both directions. It is the most common everyday measure of risk." },
  { t: "Risk", c: "basics", d: "The chance that an investment loses value or returns less than expected.", m: "Risk and return are linked: higher potential returns almost always come with higher risk of loss." },
  { t: "Benchmark", c: "basics", d: "A standard, usually a market index, that you measure your performance against.", m: "Beating a benchmark like the S&P 500 is the bar most investors are really trying to clear." },
  { t: "Index", c: "basics", d: "A basket of securities that tracks a slice of the market, like the S&P 500.", m: "An index is a measuring stick. You can't buy it directly, but index funds aim to replicate it." },
  { t: "Market capitalization", c: "basics", d: "A company's total value: its share price times its number of shares.", m: "Often shortened to 'market cap'. It sorts companies into large-cap, mid-cap and small-cap." },
  { t: "Blue chip", c: "basics", d: "A large, well-established, financially sound company.", m: "Blue chips are seen as relatively stable and dependable, though no stock is risk-free." },
  { t: "Growth stock", c: "basics", d: "A stock expected to grow faster than the market, usually reinvesting profits rather than paying dividends.", m: "Investors pay a higher price today for faster expected growth - and take the risk that the growth disappoints." },
  { t: "Value stock", c: "basics", d: "A stock that looks cheap relative to its fundamentals like earnings or assets.", m: "Value investors look for a gap between price and worth. The risk is the 'value trap', where a stock is cheap because the business is failing." },
  { t: "Bull market", c: "basics", d: "A prolonged period of rising prices and optimism.", m: "Commonly marked by a rise of 20% or more from a recent low." },
  { t: "Bear market", c: "basics", d: "A prolonged period of falling prices and pessimism.", m: "Commonly marked by a fall of 20% or more from a recent high." },
  { t: "Correction", c: "basics", d: "A drop of about 10% or more from a recent peak.", m: "Corrections are a normal, frequent part of markets, shallower and shorter than bear markets." },
  { t: "Drawdown", c: "basics", d: "The drop from a portfolio's peak value to its lowest point before recovering.", m: "Maximum drawdown is a blunt measure of how much pain a strategy put you through along the way." },
  { t: "Rally", c: "basics", d: "A period of sustained rising prices.", m: "A rally can happen inside a longer downtrend - a 'bear market rally' - and fade just as fast." },
  // orders & execution
  { t: "Market order", c: "orders", d: "An order to buy or sell immediately at the best available price.", m: "It prioritises speed over price, so the fill can be slightly worse than the last quote, especially in fast or thin markets." },
  { t: "Limit order", c: "orders", d: "An order to buy or sell only at a set price or better.", m: "It controls your price but may never fill if the market doesn't reach your limit." },
  { t: "Stop-loss", c: "orders", d: "An order that sells automatically once the price falls to a set level, to cap a loss.", m: "A stop turns into a market order when triggered, so the exit price can be worse than the stop in a fast drop." },
  { t: "Take-profit", c: "orders", d: "An order that closes a position once it reaches a target profit.", m: "It locks in gains without you watching, the mirror image of a stop-loss." },
  { t: "Bid", c: "orders", d: "The highest price a buyer is currently willing to pay.", m: "When you sell at market, you generally sell into the bid." },
  { t: "Ask", c: "orders", d: "The lowest price a seller is currently willing to accept.", m: "When you buy at market, you generally pay the ask. Also called the 'offer'." },
  { t: "Spread", c: "orders", d: "The gap between the bid and the ask price.", m: "The spread is a hidden cost of trading - you cross it every time you buy and sell. Liquid assets have tiny spreads." },
  { t: "Slippage", c: "orders", d: "The difference between the price you expected and the price you actually got.", m: "Slippage grows in fast-moving or thinly traded markets, and is a reason simulated fills look better than real ones." },
  { t: "Volume", c: "orders", d: "The number of shares or contracts traded over a period.", m: "High volume signals strong interest and usually better liquidity. Traders watch for volume to confirm a move." },
  { t: "Long", c: "orders", d: "Owning an asset in the expectation it rises in value.", m: "Being 'long' is the normal way to invest - buy, hold, hope it goes up." },
  { t: "Short selling", c: "orders", d: "Betting an asset will fall by borrowing and selling it, aiming to buy it back cheaper.", m: "Shorting has unlimited potential loss, since a price can keep rising. It is far riskier than going long." },
  { t: "Leverage", c: "orders", d: "Using borrowed money to increase the size of a position.", m: "Leverage magnifies both gains and losses. It is how small moves can wipe out an account." },
  { t: "Margin", c: "orders", d: "Borrowed money from a broker used to trade a larger position than your cash allows.", m: "Trading on margin adds leverage, interest costs and the risk of a margin call." },
  { t: "Margin call", c: "orders", d: "A broker's demand to add money when a leveraged position loses too much.", m: "If you can't meet it, the broker sells your positions - often at the worst possible time." },
  // technical
  { t: "Technical analysis", c: "technical", d: "Studying price charts and patterns to anticipate future moves.", m: "It focuses on what price is doing rather than what a company is worth. It is a tool, not a crystal ball." },
  { t: "Candlestick", c: "technical", d: "A chart element showing the open, high, low and close for a period.", m: "The body shows the open-to-close range; the wicks show the extremes. Candlesticks are the building blocks of most price charts." },
  { t: "Support", c: "technical", d: "A price level where buying has tended to stop a decline.", m: "Think of it as a floor where demand repeatedly appears. A break below it can signal weakness." },
  { t: "Resistance", c: "technical", d: "A price level where selling has tended to stop an advance.", m: "A ceiling where supply repeatedly appears. A break above it can signal strength." },
  { t: "Trend", c: "technical", d: "The general direction of a price over time - up, down or sideways.", m: "'The trend is your friend' captures the idea that moves often persist until something clearly breaks them." },
  { t: "Breakout", c: "technical", d: "When price moves decisively beyond a support or resistance level.", m: "Traders watch breakouts as potential starts of new moves - but false breakouts that snap back are common." },
  { t: "Moving average", c: "technical", d: "The average price over a set number of periods, updated as new data arrives.", m: "It smooths out noise to show the underlying trend. Common lengths are 50-day and 200-day." },
  { t: "Golden cross", c: "technical", d: "When a short-term moving average crosses above a long-term one.", m: "Often read as a bullish signal. Its opposite, the 'death cross', is read as bearish." },
  { t: "RSI", c: "technical", d: "The Relative Strength Index, a momentum gauge from 0 to 100.", m: "Readings above 70 are often called overbought and below 30 oversold - signals that can persist far longer than expected." },
  { t: "MACD", c: "technical", d: "A momentum indicator built from the difference between two moving averages.", m: "Traders watch its crossovers and divergence from price for shifts in momentum." },
  { t: "Pullback", c: "technical", d: "A temporary dip within a larger uptrend.", m: "Buyers often look to enter on pullbacks, betting the trend resumes. The risk is that the dip becomes a reversal." },
  { t: "Consolidation", c: "technical", d: "A period where price moves sideways in a range rather than trending.", m: "It often precedes a breakout, as the market pauses before its next move." },
  { t: "Momentum", c: "technical", d: "The strength and speed of a price move.", m: "Momentum strategies buy what is already rising, betting that winners keep winning for a while." },
  // fundamentals
  { t: "Fundamental analysis", c: "fundamental", d: "Valuing an asset by studying the business behind it - earnings, growth, debt and more.", m: "Where technical analysis asks 'what is price doing?', fundamental analysis asks 'what is this actually worth?'" },
  { t: "Earnings", c: "fundamental", d: "A company's profit over a period.", m: "Earnings drive long-term stock value. Companies report them quarterly, and surprises move prices sharply." },
  { t: "EPS", c: "fundamental", d: "Earnings per share: a company's profit divided by its number of shares.", m: "EPS lets you compare profitability across companies of different sizes." },
  { t: "P/E ratio", c: "fundamental", d: "The price-to-earnings ratio: share price divided by earnings per share.", m: "It shows how much investors pay per dollar of profit. A high P/E implies high growth expectations - or overvaluation." },
  { t: "Revenue", c: "fundamental", d: "The total money a company brings in from sales, before costs.", m: "Also called the 'top line'. Growing revenue is a sign of a growing business, but profit is what ultimately matters." },
  { t: "Balance sheet", c: "fundamental", d: "A snapshot of what a company owns and owes at a point in time.", m: "Assets minus liabilities equals shareholder equity. A strong balance sheet means the company can weather trouble." },
  { t: "Cash flow", c: "fundamental", d: "The actual cash moving in and out of a business.", m: "A company can report profits yet run out of cash. Free cash flow is a favourite measure of real financial health." },
  { t: "Dividend payout ratio", c: "fundamental", d: "The share of earnings a company pays out as dividends.", m: "A very high ratio can mean the dividend is stretched and vulnerable to a cut." },
  { t: "Book value", c: "fundamental", d: "A company's net worth on paper: assets minus liabilities.", m: "Comparing price to book value is a classic way value investors judge whether a stock is cheap." },
  { t: "Guidance", c: "fundamental", d: "A company's own forecast of its future results.", m: "Markets often react more to a change in guidance than to the reported results themselves." },
  { t: "Earnings season", c: "fundamental", d: "The weeks each quarter when most companies report results.", m: "Volatility tends to rise during earnings season as surprises move individual stocks." },
  // risk & psychology
  { t: "Position sizing", c: "risk", d: "Deciding how much to put into a single trade based on your risk limit.", m: "It is the practical core of risk management: size each trade so one loss never does serious damage." },
  { t: "Risk/reward ratio", c: "risk", d: "The potential loss on a trade compared with its potential gain.", m: "A 3:1 ratio risks $1 to make $3. A good ratio lets you be profitable even while losing more trades than you win." },
  { t: "Risk management", c: "risk", d: "The set of rules a trader uses to limit losses and survive bad streaks.", m: "Stops, position sizing and diversification are all risk management. It matters more than picking winners." },
  { t: "Hedge", c: "risk", d: "An investment taken to offset the risk of another.", m: "Hedging reduces downside but usually caps upside and costs something - it is insurance, not a free win." },
  { t: "Beta", c: "risk", d: "A measure of how much an asset moves relative to the overall market.", m: "A beta of 1 moves with the market; above 1 is more volatile, below 1 is less." },
  { t: "Sharpe ratio", c: "risk", d: "A measure of return earned per unit of risk taken.", m: "Higher is better. It rewards smooth returns and penalises wild ones, helping compare strategies fairly." },
  { t: "Correlation", c: "risk", d: "How closely two assets move together, from -1 to +1.", m: "True diversification needs low or negative correlation - holdings that don't all fall at once." },
  { t: "FOMO", c: "risk", d: "Fear of missing out: the urge to chase an asset that is already soaring.", m: "FOMO buying near a top is one of the most common and costly beginner mistakes." },
  { t: "Loss aversion", c: "risk", d: "The tendency to feel losses more strongly than equal gains.", m: "It is why people hold losers too long and sell winners too early - the opposite of good discipline." },
  { t: "Dollar-cost averaging", c: "risk", d: "Investing a fixed amount at regular intervals regardless of price.", m: "It removes the pressure of timing the market and smooths your average entry price over time." },
  { t: "Paper trading", c: "risk", d: "Practising trades with virtual money instead of real capital.", m: "It is the safest way to learn mechanics and test strategies - exactly what SimRaven is built for." },
  // instruments
  { t: "Bond", c: "instruments", d: "A loan to a government or company that pays interest and returns the principal later.", m: "Bonds are generally steadier than stocks and move inversely to interest rates. They are used to balance risk." },
  { t: "ETF", c: "instruments", d: "An exchange-traded fund: a basket of holdings that trades like a single stock.", m: "ETFs offer instant diversification at low cost and can be bought and sold through the day." },
  { t: "Mutual fund", c: "instruments", d: "A pooled fund, professionally managed, priced once a day at its net asset value.", m: "Unlike an ETF, you can't trade it intraday - orders fill at the day's closing NAV." },
  { t: "Index fund", c: "instruments", d: "A fund that simply tracks an index rather than trying to beat it.", m: "Low costs and broad diversification make index funds the default choice for many long-term investors." },
  { t: "REIT", c: "instruments", d: "A real estate investment trust: a company that owns income-producing property.", m: "REITs let you invest in real estate through the stock market and tend to pay high dividends." },
  { t: "Commodity", c: "instruments", d: "A raw physical good like gold, oil or wheat that can be traded.", m: "Commodities often behave differently from stocks, which is why some investors hold a little for diversification." },
  { t: "Cryptocurrency", c: "instruments", d: "A digital asset secured by cryptography and recorded on a blockchain.", m: "Crypto trades 24/7 and is highly volatile, with no earnings or central authority behind most tokens." },
  { t: "Preferred stock", c: "instruments", d: "A class of stock that pays fixed dividends and ranks ahead of common stock.", m: "It behaves a bit like a bond, with steadier income but usually less upside than common shares." },
  { t: "Bond ETF", c: "instruments", d: "An ETF that holds a basket of bonds.", m: "It gives bond exposure with the easy trading of a stock, and pays interest income." },
  // market structure
  { t: "Exchange", c: "market", d: "A marketplace where securities are bought and sold, like the NYSE or Nasdaq.", m: "Exchanges match buyers and sellers and set the rules and hours of trading." },
  { t: "Broker", c: "market", d: "A firm or app that executes your buy and sell orders on an exchange.", m: "Modern brokers are mostly apps with low or zero commissions. The broker is your gateway to the market." },
  { t: "IPO", c: "market", d: "An initial public offering: a company's first sale of stock to the public.", m: "IPOs can be volatile, as the market works out what a newly listed company is worth." },
  { t: "Ticker symbol", c: "market", d: "A short code that identifies a security, like AAPL for Apple.", m: "You search and trade by ticker. Crypto tickers often pair with a currency, like BTC-USD." },
  { t: "Market hours", c: "market", d: "The times an exchange is open for regular trading.", m: "US stock markets run roughly 9:30am to 4:00pm Eastern on weekdays. Crypto never closes." },
  { t: "After-hours trading", c: "market", d: "Trading that happens outside regular market hours.", m: "It has thinner volume and wider spreads, so prices can move sharply on little activity." },
  { t: "Short squeeze", c: "market", d: "A rapid price spike that forces short sellers to buy back, pushing the price up further.", m: "Squeezes can be violent and brief, as forced buying feeds on itself." },
  { t: "Float", c: "market", d: "The number of a company's shares actually available to trade.", m: "A small float can make a stock more volatile, since less supply is changing hands." },
  { t: "NAV", c: "market", d: "Net asset value: the per-unit value of a fund, based on its holdings.", m: "Mutual funds price once a day at NAV; ETFs trade around it through the day." },
  { t: "Expense ratio", c: "market", d: "The annual fee a fund charges, as a percentage of your investment.", m: "A 0.03% ratio costs $3 a year per $10,000; a 1% ratio costs $100. Small differences compound hugely over decades." },
  { t: "Market maker", c: "market", d: "A firm that continuously quotes buy and sell prices to keep a market liquid.", m: "Market makers earn the spread in exchange for always being willing to trade." },
  // options
  { t: "Call option", c: "options", d: "A contract giving the right to buy an asset at a set price by a set date.", m: "Calls gain value as the underlying rises. Options are leveraged and can expire worthless - advanced and risky." },
  { t: "Put option", c: "options", d: "A contract giving the right to sell an asset at a set price by a set date.", m: "Puts gain value as the underlying falls, and are often used as insurance on a position." },
  { t: "Strike price", c: "options", d: "The fixed price at which an option can be exercised.", m: "The relationship between the strike and the current price decides whether an option has value." },
  { t: "Premium", c: "options", d: "The price paid to buy an option.", m: "It is the most a buyer can lose, and what a seller collects for taking on the obligation." },
  // crypto
  { t: "Bitcoin", c: "crypto", d: "The first and largest cryptocurrency, created in 2009.", m: "Often treated as digital gold. Its price is highly volatile and it trades every day of the year." },
  { t: "Altcoin", c: "crypto", d: "Any cryptocurrency other than Bitcoin.", m: "Altcoins range from large established networks to thousands of tiny, speculative or worthless tokens." },
  { t: "Stablecoin", c: "crypto", d: "A cryptocurrency designed to hold a steady value, usually pegged to a dollar.", m: "Stablecoins are used to move value within crypto without the volatility - though not all pegs have held." },
  { t: "Blockchain", c: "crypto", d: "A shared, tamper-resistant digital ledger that records transactions.", m: "It is the technology underneath most cryptocurrencies, maintained across many computers rather than one authority." },
  { t: "HODL", c: "crypto", d: "Crypto slang for holding through volatility rather than selling.", m: "Born from a typo of 'hold', it captures a buy-and-don't-flinch mindset." },
  // portfolio & strategy
  { t: "Asset allocation", c: "portfolio", d: "How a portfolio is divided among stocks, bonds, cash and other assets.", m: "Allocation is the single biggest driver of a portfolio's risk and long-term return - bigger than individual picks." },
  { t: "Rebalancing", c: "portfolio", d: "Periodically adjusting a portfolio back to its target weights.", m: "It quietly enforces 'sell high, buy low' by trimming what grew and topping up what lagged." },
  { t: "Dividend reinvestment", c: "portfolio", d: "Automatically using dividends to buy more shares instead of taking the cash.", m: "Reinvesting turns dividends into compounding, a major driver of long-run total return." },
  { t: "Passive investing", c: "portfolio", d: "Buying and holding broad index funds rather than trying to beat the market.", m: "It bets that low costs and time beat most active stock-picking - which, over long periods, they often do." },
  { t: "Active investing", c: "portfolio", d: "Trying to beat the market by picking investments or timing moves.", m: "It offers the chance to outperform and the very real risk of underperforming after costs." },
  { t: "Time horizon", c: "portfolio", d: "How long you plan to hold an investment before needing the money.", m: "A longer horizon lets you ride out volatility and lean into higher-risk, higher-return assets." },
  { t: "Risk tolerance", c: "portfolio", d: "How much volatility and potential loss you can handle, financially and emotionally.", m: "Knowing your real tolerance - not your theoretical one - keeps you from panic-selling at the bottom." }
];

T.forEach(function (x) { x.s = slug(x.t); if (x.s === "index") x.s = "market-index"; });

function related(x) {
  return T.filter(function (y) { return y.s !== x.s && y.c === x.c; }).slice(0, 6);
}

const STYLE = `
:root{color-scheme:dark;--bg:#090B0F;--bg-2:#101318;--card:#16181E;--ink:#F5F5F7;--ink-2:#A5A8B0;--ink-3:#787c86;
--line:#292C32;--line-2:#363a42;--gold:#F5B942;--gold-2:#FFD36A;--gold-ink:#0f0c02;
--head:"Space Grotesk",-apple-system,system-ui,sans-serif;--sans:"Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--sans);font-size:16px;line-height:1.65;-webkit-font-smoothing:antialiased}
a{color:var(--gold);text-decoration:none}a:hover{color:var(--gold-2)}
.wrap{max-width:760px;margin:0 auto;padding:0 22px}
header.site{border-bottom:1px solid var(--line);padding:16px 0}
header.site .wrap{display:flex;align-items:center;justify-content:space-between}
header.site img{height:28px;display:block}
header.site .back{font-family:var(--head);font-size:14px;font-weight:600;color:var(--ink-2)}
header.site .back:hover{color:var(--ink)}
.crumb{font-size:12.5px;color:var(--ink-3);font-family:var(--head);font-weight:500;padding:20px 0 0}
.crumb a{color:var(--ink-3)}.crumb a:hover{color:var(--ink-2)}
.th{padding:14px 0 6px}
.kick{font-family:var(--head);font-weight:600;font-size:12px;letter-spacing:.06em;color:var(--gold);text-transform:uppercase;margin-bottom:12px}
h1{font-family:var(--head);font-weight:700;letter-spacing:-.03em;font-size:clamp(30px,5vw,44px);line-height:1.05;margin:0}
.def{font-size:19px;color:var(--ink);margin:18px 0 0;line-height:1.5}
.more{color:var(--ink-2);margin:14px 0 0}
.cta{display:flex;gap:12px;flex-wrap:wrap;margin:26px 0 8px}
.btn{display:inline-flex;align-items:center;gap:9px;font-family:var(--head);font-weight:600;font-size:15px;padding:12px 20px;border-radius:11px;border:1px solid transparent}
.btn.gold{background:var(--gold);color:var(--gold-ink)}.btn.gold:hover{background:var(--gold-2)}
.btn.ghost{background:transparent;color:var(--ink);border-color:var(--line-2)}.btn.ghost:hover{border-color:var(--gold);color:var(--gold)}
section{padding:24px 0;border-top:1px solid var(--line)}
h2{font-family:var(--head);font-weight:600;font-size:18px;margin:0 0 11px}
.rel{display:flex;flex-wrap:wrap;gap:9px}
.rel a{font-size:13.5px;font-weight:600;color:var(--ink-2);background:var(--card);border:1px solid var(--line);border-radius:9px;padding:8px 12px;font-family:var(--head)}
.rel a:hover{border-color:var(--gold);color:var(--ink)}
footer.site{border-top:1px solid var(--line);padding:28px 0 48px;margin-top:14px}
footer.site .flinks{display:flex;gap:18px;flex-wrap:wrap;font-family:var(--head);font-size:14px;font-weight:500;margin-bottom:14px}
footer.site .flinks a{color:var(--ink-2)}footer.site .flinks a:hover{color:var(--ink)}
footer.site .disc{color:var(--ink-3);font-size:12px;line-height:1.55}
/* hub */
.hub-hero{padding:44px 0 20px;border-bottom:1px solid var(--line)}
.search{display:flex;align-items:center;gap:9px;background:var(--card);border:1px solid var(--line-2);border-radius:11px;padding:11px 14px;margin:20px 0 0}
.search input{flex:1;background:none;border:none;outline:none;color:var(--ink);font-size:15px;font-family:var(--sans)}
.az{display:flex;flex-wrap:wrap;gap:6px;padding:18px 0 0}
.az a{font-family:var(--head);font-weight:600;font-size:13px;color:var(--ink-2);background:var(--card);border:1px solid var(--line);border-radius:7px;width:30px;height:30px;display:flex;align-items:center;justify-content:center}
.az a:hover{border-color:var(--gold);color:var(--gold)}
.lgrp{padding:22px 0 0}
.lgrp h2{font-size:22px;color:var(--gold);border-bottom:1px solid var(--line);padding-bottom:6px}
.term{display:block;padding:12px 0;border-bottom:1px solid var(--line)}
.term .tt{font-family:var(--head);font-weight:700;color:var(--ink);font-size:16px}
.term .td{color:var(--ink-3);font-size:13.5px;margin-top:3px}
.nores{color:var(--ink-3);padding:20px 0}
`;

function head(title, desc, canon, extra) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canon}">
<meta name="robots" content="index,follow">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}">
<meta name="theme-color" content="#090B0F">
<link rel="icon" type="image/x-icon" href="/favicon.ico">
<link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/glossary/style.css">
${extra || ""}
</head>`;
}
const siteHeader = `<header class="site"><div class="wrap">
<a href="/" aria-label="SimRaven home"><img src="/images/brand/simraven-logo.webp" alt="SimRaven"></a>
<a class="back" href="/glossary">Glossary A-Z</a>
</div></header>`;
const siteFooter = `<footer class="site"><div class="wrap">
<div class="flinks"><a href="/">Home</a><a href="/glossary">Glossary</a><a href="/calculators">Calculators</a><a href="/patterns">Chart patterns</a><a href="/about">About</a></div>
<p class="disc"><strong>Educational only.</strong> These definitions are for learning, not financial advice. SimRaven is a simulator - practice with virtual money, never real capital.</p>
</div></footer>`;

function termPage(x) {
  const title = `${x.t} - Definition & Meaning | SimRaven Glossary`;
  const desc = x.d + " " + x.m;
  const canon = `${ORIGIN}/glossary/${x.s}`;
  const rel = related(x);
  const jsonld = `<script type="application/ld+json">${ld({
    "@context": "https://schema.org", "@type": "DefinedTerm", "name": x.t,
    "description": x.d + " " + x.m, "inDefinedTermSet": ORIGIN + "/glossary", "url": canon,
    "termCode": x.s
  })}</script>
<script type="application/ld+json">${ld({
    "@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": ORIGIN + "/" },
      { "@type": "ListItem", "position": 2, "name": "Glossary", "item": ORIGIN + "/glossary" },
      { "@type": "ListItem", "position": 3, "name": x.t, "item": canon }
    ]
  })}</script>`;
  return head(title, desc.slice(0, 300), canon, jsonld) + `
<body>
${siteHeader}
<div class="wrap">
  <div class="crumb"><a href="/">Home</a> › <a href="/glossary">Glossary</a> › ${esc(x.t)}</div>
  <div class="th">
    <div class="kick">${esc(CATS[x.c])}</div>
    <h1>${esc(x.t)}</h1>
    <p class="def">${esc(x.d)}</p>
    <p class="more">${esc(x.m)}</p>
  </div>
  <div class="cta">
    <a class="btn gold" href="/app">See it in the simulator →</a>
    <a class="btn ghost" href="/glossary">Browse the glossary</a>
  </div>
</div>
<div class="wrap">
  ${rel.length ? `<section><h2>Related terms</h2><div class="rel">${rel.map(function (y) { return `<a href="/glossary/${y.s}">${esc(y.t)}</a>`; }).join("")}</div></section>` : ""}
</div>
${siteFooter}
</body>
</html>`;
}

function hubPage() {
  const title = "Trading & Investing Glossary - " + T.length + " Terms Explained | SimRaven";
  const desc = "A plain-English glossary of " + T.length + " trading and investing terms, from bid-ask spread to compound interest. Clear definitions, free, no sign-up.";
  const canon = ORIGIN + "/glossary";
  const sorted = T.slice().sort(function (a, b) { return a.t.toLowerCase() < b.t.toLowerCase() ? -1 : 1; });
  const letters = {};
  sorted.forEach(function (x) { const L = x.t[0].toUpperCase(); (letters[L] = letters[L] || []).push(x); });
  const azKeys = Object.keys(letters).sort();
  const az = azKeys.map(function (L) { return `<a href="#${L}">${L}</a>`; }).join("");
  const groups = azKeys.map(function (L) {
    return `<div class="lgrp" id="${L}"><h2>${L}</h2>` + letters[L].map(function (x) {
      return `<a class="term" href="/glossary/${x.s}" data-s="${esc(x.t.toLowerCase())} ${esc(x.d.toLowerCase())}"><div class="tt">${esc(x.t)}</div><div class="td">${esc(x.d)}</div></a>`;
    }).join("") + `</div>`;
  }).join("");
  const jsonld = `<script type="application/ld+json">${ld({
    "@context": "https://schema.org", "@type": "DefinedTermSet", "name": "SimRaven Trading & Investing Glossary",
    "description": desc, "url": canon, "hasDefinedTerm": sorted.map(function (x) { return { "@type": "DefinedTerm", "name": x.t, "url": ORIGIN + "/glossary/" + x.s }; })
  })}</script>`;
  return head(title, desc, canon, jsonld) + `
<body>
${siteHeader}
<div class="hub-hero"><div class="wrap">
  <h1>Trading &amp; investing glossary</h1>
  <p style="color:var(--ink-2);margin-top:11px">${T.length} terms in plain English - from the bid-ask spread to compound interest.</p>
  <div class="search"><input id="q" type="search" placeholder="Search terms…" autocomplete="off" aria-label="Search glossary"></div>
  <div class="az">${az}</div>
</div></div>
<div class="wrap" id="list">${groups}<div class="nores" id="nores" style="display:none">No terms match that search.</div></div>
${siteFooter}
<script>
(function(){var q=document.getElementById("q");q.addEventListener("input",function(){
var v=q.value.trim().toLowerCase(),any=false;
document.querySelectorAll(".term").forEach(function(t){var hit=!v||t.getAttribute("data-s").indexOf(v)>-1;t.style.display=hit?"":"none";if(hit)any=true;});
document.querySelectorAll(".lgrp").forEach(function(g){var vis=[].some.call(g.querySelectorAll(".term"),function(t){return t.style.display!=="none";});g.style.display=vis?"":"none";});
document.getElementById("nores").style.display=any?"none":"";
});})();
</script>
</body>
</html>`;
}

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, "style.css"), STYLE.trim() + "\n");
fs.writeFileSync(path.join(OUT, "index.html"), hubPage());
T.forEach(function (x) { fs.writeFileSync(path.join(OUT, x.s + ".html"), termPage(x)); });
console.log("Generated " + T.length + " glossary term pages + hub.");
