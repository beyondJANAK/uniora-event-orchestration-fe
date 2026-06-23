"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { adminMasterDataApi } from "@/lib/api";
import type { MasterDataReq, MasterDataRes, CurrencyReq, CurrencyRes, PaginatedRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

interface MasterDataGroup {
  save: (data: MasterDataReq) => Promise<{ data: number }>;
  toggle: (id: number) => Promise<{ data: number }>;
  list: (filter: { searchValue?: string; page?: number; size?: number }) => Promise<{ data: PaginatedRes<MasterDataRes> }>;
}

const GROUPS: Record<string, MasterDataGroup> = {
  eventTypes: adminMasterDataApi.eventTypes,
  eventCategories: adminMasterDataApi.eventCategories,
  venueTypes: adminMasterDataApi.venueTypes,
  seatTypes: adminMasterDataApi.seatTypes,
  ticketCategories: adminMasterDataApi.ticketCategories,
};

const TABS: Array<{ key: string; label: string; singular: string; hasIcon: boolean; hasColor: boolean }> = [
  { key: "eventTypes", label: "Event Types", singular: "Event Type", hasIcon: true, hasColor: false },
  { key: "eventCategories", label: "Event Categories", singular: "Event Category", hasIcon: true, hasColor: false },
  { key: "venueTypes", label: "Venue Types", singular: "Venue Type", hasIcon: false, hasColor: false },
  { key: "seatTypes", label: "Seat Types", singular: "Seat Type", hasIcon: false, hasColor: false },
  { key: "ticketCategories", label: "Ticket Categories", singular: "Ticket Category", hasIcon: false, hasColor: true },
];

export default function MasterDataPage() {
  const [active, setActive] = useState<string>("eventTypes");
  const activeTab = TABS.find((t) => t.key === active);

  return (
    <div className="page">
      <div className="page__header-row">
        <div>
          <h1 className="page__title">Master Data</h1>
          <p className="page__subtitle">Manage dropdown options used across events, venues, and tickets</p>
        </div>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.key} className={`tabs__tab ${active === t.key ? "tabs__tab--active" : ""}`} onClick={() => setActive(t.key)}>
            {t.label}
          </button>
        ))}
        <button className={`tabs__tab ${active === "currencies" ? "tabs__tab--active" : ""}`} onClick={() => setActive("currencies")}>
          Currencies
        </button>
      </div>

      {activeTab && (
        <MasterDataTab
          key={activeTab.key}
          group={GROUPS[activeTab.key]}
          label={activeTab.label}
          singularLabel={activeTab.singular}
          hasIcon={activeTab.hasIcon}
          hasColor={activeTab.hasColor}
        />
      )}
      {active === "currencies" && <CurrencyTab />}
    </div>
  );
}

function MasterDataTab({ group, label, singularLabel, hasIcon, hasColor }: {
  group: MasterDataGroup; label: string; singularLabel: string; hasIcon: boolean; hasColor: boolean;
}) {
  const { toast } = useToast();
  const [items, setItems] = useState<MasterDataRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [editItem, setEditItem] = useState<MasterDataRes | "new" | null>(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await group.list({ searchValue: search, page, size: pageSize });
      setItems(res.data.content || []);
      setTotalPages(res.data.totalPages || 1);
      setTotalElements(res.data.totalElements || 0);
    } catch (err) {
      toast(err instanceof Error ? err.message : `Failed to load ${label.toLowerCase()}`, "error");
    } finally { setLoading(false); }
  }, [group, search, page, pageSize, toast, label]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  function handleSearch(v: string) {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setSearch(v); setPage(1); }, 400);
  }

  async function handleToggle(item: MasterDataRes) {
    try {
      await group.toggle(item.id);
      toast(`${item.name} ${item.active ? "deactivated" : "activated"}`, "success");
      fetchItems();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
  }

  const colCount = 4 + (hasIcon ? 1 : 0) + (hasColor ? 1 : 0);

  return (
    <div className="card">
      <div style={{ padding: "14px 16px" }}>
        <div className="toolbar">
          <div className="search-bar">
            <div className="search-bar__icon"><Icon name="search" size={18} /></div>
            <input type="text" className="form-input" placeholder={`Search ${label.toLowerCase()}…`} defaultValue={search} onChange={(e) => handleSearch(e.target.value)} />
          </div>
          <div className="toolbar__right">
            <button className="btn btn--outline btn--sm" onClick={fetchItems}><Icon name="refresh" size={16} /> Refresh</button>
            <button className="btn btn--primary btn--sm" onClick={() => setEditItem("new")}><Icon name="plus" size={16} /> Add {singularLabel}</button>
          </div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th><th>Description</th>
              {hasIcon && <th>Icon</th>}
              {hasColor && <th>Color</th>}
              <th>Order</th><th>Status</th><th style={{ width: 110 }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}>{Array.from({ length: colCount }).map((_, j) => (<td key={j}><div className="skeleton" style={{ height: 16, width: "70%" }} /></td>))}</tr>
            )) : items.length === 0 ? (
              <tr><td colSpan={colCount}><div className="empty-state"><Icon name="list" size={40} className="empty-state__icon" /><p className="empty-state__text">No {label.toLowerCase()} found</p></div></td></tr>
            ) : items.map((item) => (
              <tr key={item.id}>
                <td style={{ fontWeight: 500 }}>{item.name}</td>
                <td style={{ fontSize: 13, color: "var(--text-secondary)" }}>{item.description || "—"}</td>
                {hasIcon && <td style={{ fontSize: 13 }}>{item.iconName || "—"}</td>}
                {hasColor && (
                  <td>
                    {item.colorCode ? (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <span style={{ width: 14, height: 14, borderRadius: 4, background: item.colorCode, border: "1px solid var(--border)", display: "inline-block" }} />
                        {item.colorCode}
                      </span>
                    ) : "—"}
                  </td>
                )}
                <td style={{ fontSize: 13 }}>{item.displayOrder}</td>
                <td><span className={`badge ${item.active ? "badge--active" : "badge--inactive"}`}>{item.active ? "Active" : "Inactive"}</span></td>
                <td style={{ display: "flex", gap: 6 }}>
                  <button className="btn btn--outline btn--sm" onClick={() => setEditItem(item)} title="Edit"><Icon name="edit" size={14} /></button>
                  <button className="btn btn--outline btn--sm" onClick={() => handleToggle(item)} title={item.active ? "Deactivate" : "Activate"}>
                    <Icon name={item.active ? "eye-off" : "check"} size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!loading && items.length > 0 && (
        <div className="pagination">
          <span>Showing {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, totalElements)} of {totalElements}</span>
          <div className="pagination__controls">
            <button className="pagination__btn" disabled={page <= 1} onClick={() => setPage(page - 1)}><Icon name="chevron-left" size={16} /></button>
            <span style={{ padding: "0 8px", fontSize: 13 }}>{page} / {totalPages}</span>
            <button className="pagination__btn" disabled={page >= totalPages} onClick={() => setPage(page + 1)}><Icon name="chevron-right" size={16} /></button>
          </div>
        </div>
      )}

      <MasterDataFormModal
        open={editItem !== null}
        item={editItem === "new" ? null : editItem}
        label={singularLabel}
        hasIcon={hasIcon}
        hasColor={hasColor}
        onClose={() => setEditItem(null)}
        save={group.save}
        onSuccess={() => { setEditItem(null); fetchItems(); }}
      />
    </div>
  );
}

function MasterDataFormModal({ open, item, label, hasIcon, hasColor, onClose, save, onSuccess }: {
  open: boolean;
  item: MasterDataRes | null;
  label: string;
  hasIcon: boolean;
  hasColor: boolean;
  onClose: () => void;
  save: (data: MasterDataReq) => Promise<{ data: number }>;
  onSuccess: () => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState<MasterDataReq>({ name: "", description: "", iconName: "", colorCode: "", displayOrder: 0 });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (item) {
      setForm({ id: item.id, name: item.name, description: item.description || "", iconName: item.iconName || "", colorCode: item.colorCode || "", displayOrder: item.displayOrder });
    } else {
      setForm({ name: "", description: "", iconName: "", colorCode: "", displayOrder: 0 });
    }
  }, [item, open]);

  async function submit() {
    if (!form.name.trim()) { toast("Name is required", "error"); return; }
    setLoading(true);
    try {
      await save(form);
      toast(`${label} ${item ? "updated" : "created"}`, "success");
      onSuccess();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Failed", "error");
    } finally { setLoading(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={item ? `Edit ${label}` : `Add ${label}`}>
      <div className="form-group"><label>Name</label><input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus /></div>
      <div className="form-group"><label>Description</label><textarea className="form-input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ resize: "vertical" }} /></div>
      {hasIcon && (
        <div className="form-group">
          <label>Icon Name <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
          <input className="form-input" placeholder="e.g. calendar, music" value={form.iconName} onChange={(e) => setForm({ ...form, iconName: e.target.value })} />
        </div>
      )}
      {hasColor && (
        <div className="form-group">
          <label>Color Code <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input type="color" value={form.colorCode || "#000000"} onChange={(e) => setForm({ ...form, colorCode: e.target.value })}
              style={{ width: 40, height: 36, border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", cursor: "pointer", padding: 0 }} />
            <input className="form-input" placeholder="#RRGGBB" value={form.colorCode} onChange={(e) => setForm({ ...form, colorCode: e.target.value })} />
          </div>
        </div>
      )}
      <div className="form-group"><label>Display Order</label><input type="number" className="form-input" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })} /></div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`} disabled={loading || !form.name.trim()} onClick={submit}>{item ? "Save" : "Create"}</button>
      </div>
    </Modal>
  );
}

function CurrencyTab() {
  const { toast } = useToast();
  const [items, setItems] = useState<CurrencyRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [editItem, setEditItem] = useState<CurrencyRes | "new" | null>(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminMasterDataApi.currencies.list({ searchValue: search, page, size: pageSize });
      setItems(res.data.content || []);
      setTotalPages(res.data.totalPages || 1);
      setTotalElements(res.data.totalElements || 0);
    } catch (err) { toast(err instanceof Error ? err.message : "Failed to load currencies", "error"); }
    finally { setLoading(false); }
  }, [search, page, pageSize, toast]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  function handleSearch(v: string) {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => { setSearch(v); setPage(1); }, 400);
  }

  async function handleToggle(item: CurrencyRes) {
    try {
      await adminMasterDataApi.currencies.toggle(item.id);
      toast(`${item.code} ${item.active ? "deactivated" : "activated"}`, "success");
      fetchItems();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
  }

  return (
    <div className="card">
      <div style={{ padding: "14px 16px" }}>
        <div className="toolbar">
          <div className="search-bar">
            <div className="search-bar__icon"><Icon name="search" size={18} /></div>
            <input type="text" className="form-input" placeholder="Search currencies…" defaultValue={search} onChange={(e) => handleSearch(e.target.value)} />
          </div>
          <div className="toolbar__right">
            <button className="btn btn--outline btn--sm" onClick={fetchItems}><Icon name="refresh" size={16} /> Refresh</button>
            <button className="btn btn--primary btn--sm" onClick={() => setEditItem("new")}><Icon name="plus" size={16} /> Add Currency</button>
          </div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Code</th><th>Name</th><th>Symbol</th><th>Default</th><th>Status</th><th style={{ width: 110 }}></th></tr></thead>
          <tbody>
            {loading ? Array.from({ length: 4 }).map((_, i) => (
              <tr key={i}>{Array.from({ length: 6 }).map((_, j) => (<td key={j}><div className="skeleton" style={{ height: 16, width: "70%" }} /></td>))}</tr>
            )) : items.length === 0 ? (
              <tr><td colSpan={6}><div className="empty-state"><Icon name="list" size={40} className="empty-state__icon" /><p className="empty-state__text">No currencies found</p></div></td></tr>
            ) : items.map((item) => (
              <tr key={item.id}>
                <td style={{ fontWeight: 500 }}>{item.code}</td>
                <td>{item.name}</td>
                <td>{item.symbol || "—"}</td>
                <td>{item.default ? <span className="badge badge--active">Default</span> : "—"}</td>
                <td><span className={`badge ${item.active ? "badge--active" : "badge--inactive"}`}>{item.active ? "Active" : "Inactive"}</span></td>
                <td style={{ display: "flex", gap: 6 }}>
                  <button className="btn btn--outline btn--sm" onClick={() => setEditItem(item)} title="Edit"><Icon name="edit" size={14} /></button>
                  <button className="btn btn--outline btn--sm" onClick={() => handleToggle(item)} title={item.active ? "Deactivate" : "Activate"}>
                    <Icon name={item.active ? "eye-off" : "check"} size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!loading && items.length > 0 && (
        <div className="pagination">
          <span>Showing {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, totalElements)} of {totalElements}</span>
          <div className="pagination__controls">
            <button className="pagination__btn" disabled={page <= 1} onClick={() => setPage(page - 1)}><Icon name="chevron-left" size={16} /></button>
            <span style={{ padding: "0 8px", fontSize: 13 }}>{page} / {totalPages}</span>
            <button className="pagination__btn" disabled={page >= totalPages} onClick={() => setPage(page + 1)}><Icon name="chevron-right" size={16} /></button>
          </div>
        </div>
      )}

      <CurrencyFormModal open={editItem !== null} item={editItem === "new" ? null : editItem} onClose={() => setEditItem(null)} onSuccess={() => { setEditItem(null); fetchItems(); }} />
    </div>
  );
}

function CurrencyFormModal({ open, item, onClose, onSuccess }: { open: boolean; item: CurrencyRes | null; onClose: () => void; onSuccess: () => void }) {
  const { toast } = useToast();
  const [form, setForm] = useState<CurrencyReq>({ code: "", name: "", symbol: "", default: false });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (item) setForm({ id: item.id, code: item.code, name: item.name, symbol: item.symbol || "", default: item.default });
    else setForm({ code: "", name: "", symbol: "", default: false });
  }, [item, open]);

  async function submit() {
    if (!form.code.trim() || !form.name.trim()) { toast("Code and name are required", "error"); return; }
    setLoading(true);
    try {
      await adminMasterDataApi.currencies.save(form);
      toast(`Currency ${item ? "updated" : "created"}`, "success");
      onSuccess();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setLoading(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={item ? "Edit Currency" : "Add Currency"}>
      <div className="form-row">
        <div className="form-group"><label>Code</label><input className="form-input" placeholder="NPR" maxLength={3} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} autoFocus /></div>
        <div className="form-group"><label>Symbol</label><input className="form-input" placeholder="₨" value={form.symbol} onChange={(e) => setForm({ ...form, symbol: e.target.value })} /></div>
      </div>
      <div className="form-group"><label>Name</label><input className="form-input" placeholder="Nepalese Rupee" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
      <div className="form-group">
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontWeight: 400 }}>
          <input type="checkbox" checked={form.default || false} onChange={(e) => setForm({ ...form, default: e.target.checked })} />
          Set as default currency
        </label>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`} disabled={loading || !form.code.trim() || !form.name.trim()} onClick={submit}>{item ? "Save" : "Create"}</button>
      </div>
    </Modal>
  );
}
