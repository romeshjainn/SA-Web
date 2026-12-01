import { redirect } from "next/navigation";

export default async function InvestmentsWalletsPage({ searchParams }: PageProps<"/investments-wallets">) {
  const { new: isNew } = await searchParams;
  redirect(isNew === "1" ? "/money?new=1" : "/money");
}
