package com.vault.personal;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public class BankSmsFilterTest {

    private static final String DEBIT = "Rs.500.00 debited from a/c XX1234 on 01-12-26. Avl bal Rs 1,000";

    @Test
    public void acceptsBankHeadersOnly() {
        assertTrue(BankSmsFilter.isBankSender("VM-HDFCBK"));
        assertTrue(BankSmsFilter.isBankSender("AD-ICICIT-S"));
        assertTrue(BankSmsFilter.isBankSender("jd-sbiupi-t"));
        assertTrue(BankSmsFilter.isBankSender("VM-SBICRD"));
        assertFalse(BankSmsFilter.isBankSender("AD-HDFCBK-P"));
        assertFalse(BankSmsFilter.isBankSender("VM-HDFCLI"));
        assertFalse(BankSmsFilter.isBankSender("VM-SBIMF"));
        assertFalse(BankSmsFilter.isBankSender("VM-SWIGGY"));
        assertFalse(BankSmsFilter.isBankSender("+919812345678"));
        assertFalse(BankSmsFilter.isBankSender(null));
    }

    @Test
    public void dropsOtps() {
        String sender = "VM-HDFCBK";
        assertFalse(BankSmsFilter.isRelevant(sender, "123456 is your OTP for txn of Rs 500. Do not share it."));
        assertFalse(BankSmsFilter.isRelevant(sender, "OTP is 1234 for payment of INR 500 at Amazon. Never share OTP with anyone."));
        assertFalse(BankSmsFilter.isRelevant(sender, "Your verification code 998877 to pay Rs 20"));
        assertFalse(BankSmsFilter.isRelevant(sender, "Use one time password 4433 to send Rs.10"));
        assertFalse(BankSmsFilter.isRelevant(sender, "456789 is your secret code to transfer Rs 900"));
    }

    @Test
    public void keepsTransactionsThatCarryASafetyWarning() {
        assertTrue(BankSmsFilter.isRelevant("VM-HDFCBK", DEBIT + ". Never share OTP or PIN with anyone."));
    }

    @Test
    public void dropsUnrelatedBodies() {
        assertTrue(BankSmsFilter.isRelevant("VM-HDFCBK", DEBIT));
        assertTrue(BankSmsFilter.isRelevant("VM-SBIUPI", "Dear UPI user A/C X1234 debited by 500.0 on date 01Dec26 trf to A Refno 123456789012"));
        assertFalse(BankSmsFilter.isRelevant("VM-HDFCBK", "Your service request 12345 is closed"));
        assertFalse(BankSmsFilter.isRelevant("VM-SWIGGY", DEBIT));
    }
}
