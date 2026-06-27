"use client";

import { useState, useEffect, useCallback } from "react";
import { ticketTypeApi, masterDataApi } from "@/lib/api";
import type { TicketTypeReq, TicketTypeRes, MasterDataRes, CurrencyRes } from "@/lib/types";
import { useToast } from "@/components/toast";
import Icon from "@/components/icon";
import Modal from "@/components/modal";

function emptyForm(): TicketTypeReq {
  return { name: "", description: "", ticketCategoryId: 0, price: 0, totalQuantity: 1, minPerOrder: 1, maxPerOrder: 10, displayOrder: 0 };
}

export default function TicketsTab({ eventId, isFree, maxCapacity, eventCurrencyId, eventStartDate, eventStartTime, eventEndDate, eventEndTime }: {
  eventId: number; isFree: boolean; maxCapacity: number | null; eventCurrencyId: number | null;
  eventStartDate?: string; eventStartTime?: string; eventEndDate?: string; eventEndTime?: string;
}) {
  const { toast } = useToast();
  const [tickets, setTickets] = useState<TicketTypeRes[]>([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<MasterDataRes[]>([]);
  const [seatTypes, setSeatTypes] = useState<MasterDataRes[]>([]);
  const [currencies, setCurrencies] = useState<CurrencyRes[]>([]);
  const [formModal, setFormModal] = useState<TicketTypeRes | "new" | null>(null);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await ticketTypeApi.list(eventId);
      setTickets(res.data);
    } catch (err) { toast(err instanceof Error ? err.message : "Failed to load ticket types", "error"); }
    finally { setLoading(false); }
  }, [eventId, toast]);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);
  useEffect(() => {
    masterDataApi.getTicketCategories().then((r) => setCategories(r.data)).catch(() => {});
    masterDataApi.getSeatTypes().then((r) => setSeatTypes(r.data)).catch(() => {});
    masterDataApi.getCurrencies().then((r) => setCurrencies(r.data)).catch(() => {});
  }, []);

  async function handleToggle(t: TicketTypeRes) {
    try {
      await ticketTypeApi.toggle(eventId, t.id);
      toast(`${t.name} ${t.active ? "deactivated" : "activated"}`, "success");
      fetchTickets();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
  }

  return (
    <div className="card">
      <div className="card__body">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <p style={{ fontSize: 13, color: "var(--text-tertiary)" }}>
            {isFree ? "This is a free event — a complimentary Free Entry ticket type was created automatically." : "Ticket types control how many seats are sold and at what price."}
            {maxCapacity ? ` Event max capacity: ${maxCapacity}.` : ""}
          </p>
          <button className="btn btn--primary btn--sm" onClick={() => setFormModal("new")}><Icon name="plus" size={16} /> Add Ticket Type</button>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Available</th><th>Sold</th><th>Status</th><th style={{ width: 90 }}></th></tr></thead>
            <tbody>
              {loading ? Array.from({ length: 3 }).map((_, i) => (
                <tr key={i}>{Array.from({ length: 7 }).map((_, j) => (<td key={j}><div className="skeleton" style={{ height: 16, width: "70%" }} /></td>))}</tr>
              )) : tickets.length === 0 ? (
                <tr><td colSpan={7}><div className="empty-state"><Icon name="tag" size={40} className="empty-state__icon" /><p className="empty-state__text">No ticket types yet</p></div></td></tr>
              ) : tickets.map((t) => (
                <tr key={t.id}>
                  <td>
                    <div style={{ fontWeight: 500, fontSize: 14 }}>{t.name}</div>
                    {t.sectionName && <div style={{ fontSize: 12, color: "var(--text-tertiary)" }}>{t.sectionName}{t.seatTypeName ? ` · ${t.seatTypeName}` : ""}</div>}
                  </td>
                  <td style={{ fontSize: 13 }}>{t.ticketCategoryName || "—"}</td>
                  <td style={{ fontSize: 13 }}>{t.price === 0 ? "Free" : `${t.currencyCode || ""} ${t.price.toFixed(2)}`}</td>
                  <td style={{ fontSize: 13 }}>{t.availableQuantity} / {t.totalQuantity}</td>
                  <td style={{ fontSize: 13 }}>{t.soldQuantity}</td>
                  <td>
                    {t.soldOut ? <span className="badge badge--pending">Sold Out</span> : <span className={`badge ${t.active ? "badge--active" : "badge--inactive"}`}>{t.active ? "Active" : "Inactive"}</span>}
                  </td>
                  <td style={{ display: "flex", gap: 6 }}>
                    <button className="btn btn--outline btn--sm" onClick={() => setFormModal(t)} title="Edit"><Icon name="edit" size={14} /></button>
                    <button className="btn btn--outline btn--sm" onClick={() => handleToggle(t)} title={t.active ? "Deactivate" : "Activate"}>
                      <Icon name={t.active ? "eye-off" : "check"} size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <TicketFormModal
        open={formModal !== null}
        ticket={formModal === "new" ? null : formModal}
        categories={categories}
        seatTypes={seatTypes}
        currencies={currencies}
        isFree={isFree}
        eventCurrencyId={eventCurrencyId}
        defaultSaleStart={eventStartDate && eventStartTime ? `${eventStartDate}T${eventStartTime.slice(0, 5)}` : undefined}
        defaultSaleEnd={eventEndDate && eventEndTime ? `${eventEndDate}T${eventEndTime.slice(0, 5)}` : undefined}
        onClose={() => setFormModal(null)}
        onSubmit={(data) => ticketTypeApi.save(eventId, data)}
        onSuccess={() => { setFormModal(null); fetchTickets(); }}
      />
    </div>
  );
}

function TicketFormModal({ open, ticket, categories, seatTypes, currencies, isFree, eventCurrencyId, defaultSaleStart, defaultSaleEnd, onClose, onSubmit, onSuccess }: {
  open: boolean; ticket: TicketTypeRes | null; categories: MasterDataRes[]; seatTypes: MasterDataRes[]; currencies: CurrencyRes[]; isFree: boolean; eventCurrencyId: number | null;
  defaultSaleStart?: string; defaultSaleEnd?: string;
  onClose: () => void; onSubmit: (data: TicketTypeReq) => Promise<unknown>; onSuccess: () => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState<TicketTypeReq>(emptyForm());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ticket) {
      setForm({
        id: ticket.id, name: ticket.name, description: ticket.description || "", ticketCategoryId: ticket.ticketCategoryId,
        price: ticket.price, currencyId: ticket.currencyId || eventCurrencyId || undefined, totalQuantity: ticket.totalQuantity,
        seatTypeId: ticket.seatTypeId || undefined, sectionName: ticket.sectionName || "",
        saleStartDate: ticket.saleStartDate || "", saleEndDate: ticket.saleEndDate || "",
        minPerOrder: ticket.minPerOrder, maxPerOrder: ticket.maxPerOrder, displayOrder: ticket.displayOrder,
      });
    } else {
      setForm({ ...emptyForm(), currencyId: eventCurrencyId || undefined, saleStartDate: defaultSaleStart || "", saleEndDate: defaultSaleEnd || "" });
    }
  }, [ticket, open, isFree, defaultSaleStart, defaultSaleEnd]);

  async function submit() {
    if (!form.name.trim() || !form.ticketCategoryId || form.totalQuantity < 1) {
      toast("Name, category, and a positive total quantity are required", "error");
      return;
    }
    setLoading(true);
    try {
      await onSubmit({
        ...form,
        currencyId: form.currencyId || undefined,
        seatTypeId: form.seatTypeId || undefined,
        saleStartDate: form.saleStartDate || undefined,
        saleEndDate: form.saleEndDate || undefined,
      });
      toast(`Ticket type ${ticket ? "updated" : "created"}`, "success");
      onSuccess();
    } catch (err) { toast(err instanceof Error ? err.message : "Failed", "error"); }
    finally { setLoading(false); }
  }

  return (
    <Modal open={open} onClose={onClose} title={ticket ? "Edit Ticket Type" : "Add Ticket Type"} width="560px">
      <div className="form-group"><label>Name</label><input className="form-input" placeholder="VIP Gold, Early Bird…" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus /></div>
      <div className="form-group"><label>Description <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
        <input className="form-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </div>
      <div className="form-row">
        <div className="form-group"><label>Category</label>
          <select className="form-select" value={form.ticketCategoryId} onChange={(e) => setForm({ ...form, ticketCategoryId: Number(e.target.value) })}>
            <option value={0} disabled>Select…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="form-group"><label>Seat Type <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
          <select className="form-select" value={form.seatTypeId || 0} onChange={(e) => setForm({ ...form, seatTypeId: Number(e.target.value) || undefined })}>
            <option value={0}>None</option>
            {seatTypes.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group"><label>Price {isFree && <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(must be 0 — free event)</span>}</label>
          <input type="number" min={0} step="0.01" className="form-input" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} disabled={isFree} />
        </div>
        <div className="form-group"><label>Currency</label>
          <input className="form-input" value={currencies.find((c) => c.id === form.currencyId)?.code || "—"} readOnly style={{ background: "var(--bg-subtle)", color: "var(--text-secondary)", cursor: "default" }} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group"><label>Total Quantity</label><input type="number" min={1} className="form-input" value={form.totalQuantity} onChange={(e) => setForm({ ...form, totalQuantity: Number(e.target.value) })} /></div>
        <div className="form-group"><label>Section Name <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(optional)</span></label>
          <input className="form-input" placeholder="Section A, Balcony Left…" value={form.sectionName} onChange={(e) => setForm({ ...form, sectionName: e.target.value })} />
        </div>
      </div>
      <div className="form-row">
        <div className="form-group"><label>Min Per Order</label><input type="number" min={1} className="form-input" value={form.minPerOrder} onChange={(e) => setForm({ ...form, minPerOrder: Number(e.target.value) })} /></div>
        <div className="form-group"><label>Max Per Order</label><input type="number" min={1} className="form-input" value={form.maxPerOrder} onChange={(e) => setForm({ ...form, maxPerOrder: Number(e.target.value) })} /></div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>Sale Start <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(defaults to event start)</span></label>
          <input type="datetime-local" className="form-input" value={form.saleStartDate} onChange={(e) => setForm({ ...form, saleStartDate: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Sale End <span style={{ color: "var(--text-tertiary)", fontWeight: 400 }}>(defaults to event end)</span></label>
          <input type="datetime-local" className="form-input" value={form.saleEndDate} onChange={(e) => setForm({ ...form, saleEndDate: e.target.value })} />
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
        <button className="btn btn--outline" onClick={onClose}>Cancel</button>
        <button className={`btn btn--primary ${loading ? "btn--loading" : ""}`} disabled={loading} onClick={submit}>{ticket ? "Save" : "Create"}</button>
      </div>
    </Modal>
  );
}
