
// Kraken API Types

export interface KrakenCredentials {
  apiKey: string;
  apiSecret: string;
}

export interface KrakenServerTime {
  unixtime: number;
  rfc1123: string;
}

export interface KrakenAssetInfo {
  [key: string]: {
    aclass: string;
    altname: string;
    decimals: number;
    display_decimals: number;
  };
}

export interface KrakenPairInfo {
  [key: string]: {
    altname: string;
    wsname: string;
    aclass_base: string;
    base: string;
    aclass_quote: string;
    quote: string;
    pair_decimals: number;
    cost_decimals: number;
    lot_decimals: number;
    lot_multiplier: number;
    ordermin: string;
    costmin: string;
    tick_size: string;
    status: string;
  };
}

export interface KrakenTickerInfo {
  [key: string]: {
    a: [string, string, string]; // ask [price, whole lot volume, lot volume]
    b: [string, string, string]; // bid [price, whole lot volume, lot volume]
    c: [string, string]; // last trade [price, lot volume]
    v: [string, string]; // volume [today, last 24 hours]
    p: [string, string]; // volume weighted average price [today, last 24 hours]
    t: [number, number]; // number of trades [today, last 24 hours]
    l: [string, string]; // low [today, last 24 hours]
    h: [string, string]; // high [today, last 24 hours]
    o: string; // today's opening price
  };
}

export interface KrakenOHLC {
  [key: string]: Array<[
    number, // time
    string, // open
    string, // high
    string, // low
    string, // close
    string, // vwap
    string, // volume
    number  // count
  ]>;
}

export interface KrakenBalance {
  [key: string]: string;
}

export interface KrakenTradeBalance {
  eb: string; // equivalent balance
  tb: string; // trade balance
  m: string;  // margin amount of open positions
  n: string;  // unrealized net profit/loss of open positions
  c: string;  // cost basis of open positions
  v: string;  // current floating valuation of open positions
  e: string;  // equity = trade balance + unrealized net profit/loss
  mf: string; // free margin
}

export interface KrakenAPIResponse<T> {
  error: string[];
  result?: T;
}

export interface KrakenOrder {
  refid: string | null;
  userref: number;
  status: string;
  opentm: number;
  starttm: number;
  expiretm: number;
  descr: {
    pair: string;
    type: string;
    ordertype: string;
    price: string;
    price2: string;
    leverage: string;
    order: string;
    close: string;
  };
  vol: string;
  vol_exec: string;
  cost: string;
  fee: string;
  price: string;
  stopprice: string;
  limitprice: string;
  misc: string;
  oflags: string;
}

export interface KrakenOpenOrders {
  open: {
    [key: string]: KrakenOrder;
  };
}

export interface KrakenClosedOrders {
  closed: {
    [key: string]: KrakenOrder;
  };
  count: number;
}
