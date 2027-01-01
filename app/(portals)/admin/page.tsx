import Link from "next/link";

import { Card } from "@/components/ui/card";

const links = [
  ["Books", "/admin/books"],
  ["Students", "/admin/students"],
  ["Employees", "/admin/employees"],
  ["Requests", "/admin/requests"],
  ["Loans", "/admin/loans"],
  ["Fines", "/admin/fines"],
  ["Settings", "/admin/settings"],
];

export default function AdminOverview() {
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Administration</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {links.map(([label, href]) => <Link key={href} href={href}><Card className="transition hover:border-primary"><p className="font-semibold">{label}</p></Card></Link>)}
      </div>
    </div>
  );
}
