"use client";

import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "@/design-system/icons";
import {
  BarChart,
  Button,
  ChartFrame,
  DataTable,
  LineChart,
  MoneyText,
  PaymentCard,
  SecretText,
  type CardNetwork,
  type DataTableColumn,
} from "@/design-system/primitives";
import { Group, Section, Specimen } from "./layout-parts";

/* Synthetic data only. */
interface Txn {
  id: string;
  date: string;
  payee: string;
  category: string;
  amount: number;
}

const TXNS: Txn[] = [
  { id: "t1", date: "02 Nov", payee: "Electricity board", category: "Utilities", amount: -2_340 },
  { id: "t2", date: "01 Nov", payee: "Salary", category: "Income", amount: 1_25_000 },
  { id: "t3", date: "29 Oct", payee: "Grocer", category: "Food", amount: -1_812.5 },
  { id: "t4", date: "27 Oct", payee: "Insurance premium", category: "Insurance", amount: -18_450 },
];

const COLUMNS: DataTableColumn<Txn>[] = [
  { id: "payee", header: "Payee", cell: (r) => r.payee, isRowHeader: true },
  { id: "date", header: "Date", cell: (r) => r.date },
  { id: "category", header: "Category", cell: (r) => r.category },
  { id: "amount", header: "Amount", cell: (r) => <MoneyText amount={r.amount} />, align: "end" },
];

const SPEND = [
  { label: "Jun", value: 38_200 },
  { label: "Jul", value: 41_900 },
  { label: "Aug", value: 36_400 },
  { label: "Sep", value: 44_100 },
  { label: "Oct", value: 39_800 },
  { label: "Nov", value: 21_300 },
];

const NET_WORTH = [
  { label: "2021", value: 8_40_000 },
  { label: "2022", value: 10_10_000 },
  { label: "2023", value: 9_75_000 },
  { label: "2024", value: 12_60_000 },
  { label: "2025", value: 14_90_000 },
];

const INR = { style: "currency", currency: "INR", maximumFractionDigits: 0 } as const;

export function DataSection() {
  return (
    <Section id="data" title="Tables and charts" intro="Tables stack into labelled cards on phones or scroll inside their own region. Every chart has a real data table.">
      <Group title="DataTable · stack (default)">
        <DataTable caption="Recent transactions" columns={COLUMNS} rows={TXNS} getRowKey={(r) => r.id} />
      </Group>
      <Group title="DataTable · contained scroll">
        <DataTable caption="Recent transactions (scrolling)" columns={COLUMNS} rows={TXNS} getRowKey={(r) => r.id} layout="scroll" />
      </Group>
      <Group title="DataTable · empty">
        <DataTable caption="Transfers" columns={COLUMNS} rows={[]} getRowKey={(r) => r.id} emptyMessage="No transfers yet." />
      </Group>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <ChartFrame title="Monthly spend" description="September was the highest month." data={SPEND} labelHeader="Month" valueHeader="Spend" locale="en-IN" format={INR} headingLevel="h4">
          <BarChart data={SPEND} title="Monthly spend" locale="en-IN" format={INR} highlightIndex={3} />
        </ChartFrame>
        <ChartFrame title="Net worth" description="Up 77% over five years." data={NET_WORTH} labelHeader="Year" valueHeader="Net worth" locale="en-IN" format={INR} headingLevel="h4">
          <LineChart data={NET_WORTH} title="Net worth" locale="en-IN" format={INR} />
        </ChartFrame>
      </div>
    </Section>
  );
}

export function MoneySection() {
  const [revealed, setRevealed] = useState(false);
  return (
    <Section id="money" title="Money and secrets" intro="Tabular figures with Indian grouping. Secrets are masked by default and are not in the page until revealed.">
      <Group title="MoneyText">
        <dl className="grid max-w-md grid-cols-[1fr_auto] gap-x-6 gap-y-3 text-base">
          <dt className="text-muted">Balance</dt>
          <dd className="text-right text-xl">
            <MoneyText amount={12_34_567.89} />
          </dd>
          <dt className="text-muted">Premium due</dt>
          <dd className="text-right">
            <MoneyText amount={-18_450} />
          </dd>
          <dt className="text-muted">Refund (neutral tone)</dt>
          <dd className="text-right">
            <MoneyText amount={-311.1} tone="neutral" />
          </dd>
          <dt className="text-muted">US account</dt>
          <dd className="text-right">
            <MoneyText amount={1_111.11} currency="USD" locale="en-US" />
          </dd>
          <dt className="text-muted">Large</dt>
          <dd className="text-right">
            <MoneyText amount={10_08_88_000} />
          </dd>
        </dl>
      </Group>
      <Group title="SecretText" note="Fixed-length mask so the length never leaks. Mono keeps 0/O and 1/l/I apart.">
        <div className="flex flex-col gap-5">
          <Specimen label={revealed ? "password · revealed" : "password · masked"}>
            <SecretText value="Tr0ub4dor&3-Il1O0" revealed={revealed} label="Password" className="text-lg" />
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={revealed}
              leadingIcon={revealed ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
              onClick={() => setRevealed((r) => !r)}
            >
              {revealed ? "Hide" : "Reveal"}
            </Button>
          </Specimen>
          <Specimen label="card number · masked with visible tail">
            <SecretText value="4111111111114242" revealed={false} visibleTail={4} label="Card number" className="text-lg" />
          </Specimen>
          <Specimen label="recovery code · revealed">
            <SecretText value="0OQD-1lI7-5S2Z-8B6G" revealed label="Recovery code" className="text-lg" />
          </Specimen>
        </div>
      </Group>
    </Section>
  );
}

const NETWORKS: CardNetwork[] = ["visa", "mastercard", "amex", "rupay", "discover", "unknown"];

export function CardsSection() {
  return (
    <Section id="cards" title="Payment cards" intro="The main saturated colour in the product. Front only; the number is always masked here.">
      <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {NETWORKS.map((network, i) => (
          <li key={network} className="flex min-w-0 flex-col gap-2">
            <PaymentCard network={network} last4={String(4242 + i * 1111).slice(-4)} holder="Asha Rao" expiry="08/29" bankName="Synthetic Bank" />
            <span className="font-mono text-xs text-subtle">{network}</span>
          </li>
        ))}
        <li className="flex min-w-0 flex-col gap-2">
          <PaymentCard network="visa" tone="ink" last4="0007" holder="Asha Rao" expiry="01/30" bankName="Synthetic Bank" />
          <span className="font-mono text-xs text-subtle">tone · ink</span>
        </li>
        <li className="flex min-w-0 flex-col gap-2">
          <PaymentCard network="rupay" tone="paper" last4="1010" holder="Asha Rao" expiry="12/28" bankName="Synthetic Bank" />
          <span className="font-mono text-xs text-subtle">tone · paper</span>
        </li>
      </ul>
    </Section>
  );
}
