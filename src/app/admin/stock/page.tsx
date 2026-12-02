import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { StockBadge } from "@/components/stock-badge";
import { listCategoryOptions, listStockRows } from "@/lib/admin-catalog";
import { parseStockQuery, STOCK_PAGE_SIZE, type StockQuery } from "@/lib/admin-shared";
import { LOW_STOCK_THRESHOLD, stockStatus } from "@/lib/catalog";
import { requireAdmin } from "@/lib/session";

import { AdminHeader, AdminTable, SelectField, shortDate, Skeleton, Td } from "../admin-ui";
import { StockRowForm } from "../stock-row-form";

export const metadata: Metadata = {
  title: "Stock | Admin | Maison Noir",
  robots: { index: false, follow: false },
};

export default function AdminStockPage({ searchParams }: PageProps<"/admin/stock">) {
  return (
    <div className="flex flex-col gap-10">
      <AdminHeader
        title="Stock"
        description="Units on hand per product and size. Paid orders decrement these automatically."
      />
      <Suspense fallback={<Skeleton lines={10} />}>
        <StockTable searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function stockHref(query: StockQuery, page: number) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.categoryId) params.set("category", query.categoryId);
  if (query.lowOnly) params.set("filter", "low");
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `/admin/stock?${search}` : "/admin/stock";
}

async function StockTable({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin("/admin/stock");
  const query = parseStockQuery(await searchParams);
  const [{ rows, total }, categories] = await Promise.all([
    listStockRows(query),
    listCategoryOptions(),
  ]);
  const pages = Math.max(1, Math.ceil(total / STOCK_PAGE_SIZE));
  const filtered = Boolean(query.q || query.categoryId || query.lowOnly);

  return (
    <div className="flex flex-col gap-8">
      {/* A plain GET form: filters live in the URL, so results are linkable. */}
      <form action="/admin/stock" className="flex flex-wrap items-end gap-4">
        <div className="flex min-w-56 flex-1 flex-col gap-2">
          <label htmlFor="stock-q" className="eyebrow text-muted">
            Search
          </label>
          <input
            id="stock-q"
            name="q"
            type="search"
            defaultValue={query.q}
            maxLength={100}
            placeholder="Product name or reference"
            className="h-12 border border-line-strong bg-paper px-4 text-body outline-none focus:border-ink"
          />
        </div>
        <div className="min-w-48">
          <SelectField id="stock-category" name="category" label="Category" defaultValue={query.categoryId ?? ""}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectField>
        </div>
        <label className="flex h-12 items-center gap-2 text-body-sm">
          <input
            type="checkbox"
            name="filter"
            value="low"
            defaultChecked={query.lowOnly}
            className="size-4 accent-ink"
          />
          Low or sold out (≤ {LOW_STOCK_THRESHOLD})
        </label>
        <button type="submit" className="btn btn-primary btn-sm h-12">
          Apply
        </button>
        {filtered && (
          <Link href="/admin/stock" className="link-muted flex h-12 items-center text-body-sm">
            Clear
          </Link>
        )}
      </form>

      <p className="text-body-sm text-muted">
        To set an exact count, type it and press <strong className="text-ink">Set</strong>. To
        receive or write off units, type a change such as 5 or -2 and press{" "}
        <strong className="text-ink">Add</strong>.
      </p>

      {rows.length === 0 ? (
        <p className="text-body text-muted">
          {total > 0 ? (
            <Link href={stockHref(query, 1)} className="link">
              This page is past the last result. Go to page 1.
            </Link>
          ) : filtered ? (
            "No stock lines match these filters."
          ) : (
            "No stock lines yet."
          )}
        </p>
      ) : (
        <AdminTable head={["Product", "Size", "Status", "Units", "Last changed"]}>
          {rows.map((r) => {
            const label = r.size ? `${r.productName}, size ${r.size}` : r.productName;
            return (
              <tr key={r.id}>
                <Td>
                  <Link href={`/admin/products/${r.productId}`} className="link-muted text-ink">
                    {r.productName}
                  </Link>
                  <span className="block text-caption text-muted">
                    {r.reference} · {r.category}
                  </span>
                </Td>
                <Td className="whitespace-nowrap">
                  {r.size ?? <span className="text-muted">One size</span>}
                </Td>
                <Td className="whitespace-nowrap">
                  <StockBadge status={stockStatus(r.quantity)} units={r.quantity} />
                </Td>
                <Td>
                  <StockRowForm stockId={r.id} quantity={r.quantity} label={label} />
                </Td>
                <Td className="whitespace-nowrap text-caption text-muted">
                  {shortDate.format(r.updatedAt)}
                </Td>
              </tr>
            );
          })}
        </AdminTable>
      )}

      {rows.length > 0 && (
        <nav aria-label="Stock pages" className="flex flex-wrap items-center justify-between gap-4 text-body-sm">
          <p className="text-muted">
            {(query.page - 1) * STOCK_PAGE_SIZE + 1}–{Math.min(query.page * STOCK_PAGE_SIZE, total)} of{" "}
            {total} lines
          </p>
          <div className="flex gap-3">
            {query.page > 1 && (
              <Link href={stockHref(query, query.page - 1)} className="btn btn-secondary btn-sm">
                Previous
              </Link>
            )}
            {query.page < pages && (
              <Link href={stockHref(query, query.page + 1)} className="btn btn-secondary btn-sm">
                Next
              </Link>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
