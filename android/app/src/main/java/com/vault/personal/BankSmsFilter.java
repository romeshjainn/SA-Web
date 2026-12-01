package com.vault.personal;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class BankSmsFilter {

    static final String[] SENDER_PREFIXES = {
        "HDFC",
        "SBI", "CBSSBI", "ATMSBI", "SBYONO",
        "ICICI",
        "AXIS",
        "KOTAK",
        "PNB",
        "BOB",
        "CANB",
        "UNION", "UBOI",
        "IDFC",
        "YESB",
        "INDUS",
        "FEDB", "FEDSCP",
        "RBL",
        "AUBANK", "AUBSMS", "AUSFB",
        "BOI",
        "IDBI",
        "INDBNK",
        "IOB",
        "CENTBK", "CBOI",
        "BDNSMS", "BANDHN",
        "HSBC",
        "SCBANK", "SCBNK", "STANC",
        "CITI",
        "AMEX",
        "DBS",
        "KVB",
        "KTKBNK", "KBLBNK",
        "SIBSMS", "SIBBNK", "SIBLTD",
        "TMB",
        "UCOB",
        "MAHABK",
        "PSBANK",
        "JKB",
        "DCBB",
        "EQUTAS", "EQUITA",
        "UJJIVN", "UJJIVA",
        "ONECRD",
        "SLICE",
        "PAYTMB",
        "AIRBNK",
        "IPBMSG", "IPPB",
    };

    private static final Pattern HEADER = Pattern.compile("^(?:[A-Z]{2}-)?([A-Z][A-Z0-9]{2,10})(?:-([STPG]))?$");
    private static final Pattern NON_BANK = Pattern.compile("(?:LI|LIF|LIFE|MF|SE|SEC|ER|ERG|ERGO|GEN|PRU|LOM|AMC|DIR|DR|INS|HL)$");
    private static final Pattern SAFETY_WARNING = Pattern.compile(
        "\\b(?:never|do not|don'?t|not)\\b(?:\\s+\\w+){0,2}\\s+(?:share|disclose|reveal)\\b[^.!]*",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern OTP = Pattern.compile(
        "\\bO\\.?T\\.?P\\b|one[\\s-]?time[\\s-]?(?:password|passcode|pin|code)|(?:verification|security|secret|login|access|auth\\w*)\\s+code|passcode" +
        "|\\b\\d{4,8}\\b\\s+is\\s+(?:the|your)\\b|\\bcode\\s+(?:is|:)\\s*\\d{4,8}\\b",
        Pattern.CASE_INSENSITIVE
    );
    private static final Pattern MONEY = Pattern.compile("(?:\\bRs\\.?|\\bINR|₹|\\bby)\\s*:?\\s*[0-9]", Pattern.CASE_INSENSITIVE);
    private static final Pattern ACTIVITY = Pattern.compile(
        "debit|credit|spent|sent|paid|payment|received|deposit|withdraw|transfer|purchase|refund|revers|\\bbal|outstanding|limit|\\blmt",
        Pattern.CASE_INSENSITIVE
    );

    private BankSmsFilter() {}

    static boolean isBankSender(String address) {
        if (address == null) return false;
        Matcher header = HEADER.matcher(address.trim().toUpperCase(Locale.ROOT));
        if (!header.matches() || "P".equals(header.group(2))) return false;
        String core = header.group(1);
        if (NON_BANK.matcher(core).find()) return false;
        for (String prefix : SENDER_PREFIXES) {
            if (core.startsWith(prefix)) return true;
        }
        return false;
    }

    static boolean isRelevant(String address, String body) {
        if (body == null || body.length() > 1200 || !isBankSender(address)) return false;
        if (OTP.matcher(SAFETY_WARNING.matcher(body).replaceAll(" ")).find()) return false;
        return MONEY.matcher(body).find() && ACTIVITY.matcher(body).find();
    }
}
