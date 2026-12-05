import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Share2,
  Save,
  CheckSquare,
  Square,
  Wallet,
  FileText,
  Compass,
} from "lucide-react";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import { Input, Textarea } from "../components/ui/Input";
import { Badge, EmptyState, Skeleton } from "../components/ui/Feedback";
import { Progress, Tabs } from "../components/ui/Controls";
import { apiRequest } from "../config/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const DEFAULT_DOCS = [
  { id: "passport", label: "Passport / Govt ID", done: false },
  { id: "tickets", label: "Flight / Train Tickets", done: false },
  { id: "hotel", label: "Hotel Confirmations", done: false },
  { id: "insurance", label: "Travel Insurance", done: false },
];

export default function TripDetails() {
  const { id } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const { token } = useAuth();
  const toast = useToast();

  const tripId = id || state?.trip?._id || state?._id;

  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState("itinerary");

  const [newActivity, setNewActivity] = useState({});
  const [newCheckItem, setNewCheckItem] = useState("");
  const [expenseTitle, setExpenseTitle] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");

  const loadRecord = useCallback(async () => {
    if (!tripId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest(`/get-trip/${tripId}`, { token, timeoutMs: 30000 });
      const fetched = res?.trip;
      if (fetched) {
        setRecord({
          ...fetched,
          checklist:
            fetched.checklist?.length > 0 ? fetched.checklist : DEFAULT_DOCS,
          expenses: fetched.expenses || [],
          notes: fetched.notes || "",
        });
      }
    } catch (err) {
      toast.error(err.message || "Could not load trip details.");
    } finally {
      setLoading(false);
    }
  }, [tripId, token, toast]);

  useEffect(() => {
    document.title = record?.destination
      ? `${record.destination} Workspace — TripPulse`
      : "Trip Details — TripPulse";
  }, [record?.destination]);

  useEffect(() => {
    loadRecord();
  }, [loadRecord]);

  const persistUpdates = async (updatedRecord) => {
    setSaving(true);
    try {
      await apiRequest(`/update-trip/${updatedRecord._id}`, {
        method: "PUT",
        token,
        body: {
          trip: updatedRecord.trip,
          notes: updatedRecord.notes,
          checklist: updatedRecord.checklist,
          expenses: updatedRecord.expenses,
        },
      });
      toast.success("Changes saved!");
    } catch (err) {
      toast.error(err.message || "Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  const addPlace = (dayIdx) => {
    const name = (newActivity[dayIdx] || "").trim();
    if (!name || !record) return;
    const nextDays = [...(record.trip?.days || [])];
    nextDays[dayIdx] = {
      ...nextDays[dayIdx],
      places: [...(nextDays[dayIdx].places || []), { name, lat: 0, lng: 0 }],
    };
    const next = { ...record, trip: { ...record.trip, days: nextDays } };
    setRecord(next);
    setNewActivity((p) => ({ ...p, [dayIdx]: "" }));
  };

  const removePlace = (dayIdx, placeIdx) => {
    const nextDays = [...(record.trip?.days || [])];
    const places = [...(nextDays[dayIdx].places || [])];
    places.splice(placeIdx, 1);
    nextDays[dayIdx] = { ...nextDays[dayIdx], places };
    setRecord({ ...record, trip: { ...record.trip, days: nextDays } });
  };

  const movePlace = (dayIdx, placeIdx, dir) => {
    const nextDays = [...(record.trip?.days || [])];
    const places = [...(nextDays[dayIdx].places || [])];
    const target = placeIdx + dir;
    if (target < 0 || target >= places.length) return;
    const [item] = places.splice(placeIdx, 1);
    places.splice(target, 0, item);
    nextDays[dayIdx] = { ...nextDays[dayIdx], places };
    setRecord({ ...record, trip: { ...record.trip, days: nextDays } });
  };

  const totalSpent = useMemo(
    () =>
      (record?.expenses || []).reduce(
        (sum, ex) => sum + (Number(ex.amount) || 0),
        0
      ),
    [record?.expenses]
  );

  const handleShare = async () => {
    if (!record) return;
    try {
      const res = await apiRequest("/share", {
        method: "POST",
        body: {
          destination: record.destination,
          days: record.days,
          budget: record.budget,
          trip: record.trip,
        },
      });
      const url = `${window.location.origin}/share/${res.data.id}`;
      await navigator.clipboard.writeText(url);
      toast.success("Read-only share link copied!");
    } catch {
      toast.error("Could not generate share link.");
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto py-10 px-4 space-y-4">
        <Skeleton className="h-32" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!record) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <EmptyState
          icon={Compass}
          title="Trip not found"
          description="Select a trip from your Saved Trips to view and edit it."
          action={<Button onClick={() => navigate("/saved")}>Go to Saved Trips</Button>}
        />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--bg-canvas)] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="outline" size="sm" onClick={() => navigate("/saved")}>
            <ArrowLeft className="w-4 h-4" />
            Saved Trips
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={handleShare}>
              <Share2 className="w-4 h-4" />
              Share Link
            </Button>
            <Button
              size="sm"
              loading={saving}
              onClick={() => persistUpdates(record)}
            >
              <Save className="w-4 h-4" />
              Save Changes
            </Button>
          </div>
        </div>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <Badge tone="primary" className="mb-2">
                Editable Workspace
              </Badge>
              <h1 className="font-display text-3xl font-extrabold">
                {record.destination}
              </h1>
              <p className="text-sm text-[var(--text-secondary)]">
                {record.days} days • Planned Budget ₹
                {Number(record.budget || 0).toLocaleString("en-IN")}
              </p>
            </div>

            <Tabs
              activeId={tab}
              onChange={setTab}
              tabs={[
                { id: "itinerary", label: "Itinerary" },
                { id: "budget", label: "Budget Tracker" },
                { id: "checklist", label: "Checklist & Notes" },
              ]}
            />
          </div>
        </Card>

        {tab === "itinerary" && (
          <div className="space-y-5">
            {(record.trip?.days || []).map((dayObj, dayIdx) => (
              <Card key={dayObj.day || dayIdx}>
                <h2 className="font-display text-xl font-bold text-[var(--color-primary)] mb-4">
                  Day {dayObj.day || dayIdx + 1}
                </h2>
                <div className="space-y-2 mb-4">
                  {(dayObj.places || []).map((place, pIdx) => (
                    <div
                      key={`${place.name}-${pIdx}`}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[var(--bg-surface-muted)]"
                    >
                      <span className="text-sm font-medium">{place.name}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => movePlace(dayIdx, pIdx, -1)}
                          aria-label="Move up"
                          className="p-1.5 rounded-lg hover:bg-[var(--bg-surface)] cursor-pointer"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => movePlace(dayIdx, pIdx, 1)}
                          aria-label="Move down"
                          className="p-1.5 rounded-lg hover:bg-[var(--bg-surface)] cursor-pointer"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removePlace(dayIdx, pIdx)}
                          aria-label={`Remove ${place.name}`}
                          className="p-1.5 rounded-lg text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <Input
                    placeholder="Add activity or stop..."
                    aria-label={`Add activity to Day ${dayObj.day || dayIdx + 1}`}
                    value={newActivity[dayIdx] || ""}
                    onChange={(e) =>
                      setNewActivity((p) => ({ ...p, [dayIdx]: e.target.value }))
                    }
                  />
                  <Button type="button" onClick={() => addPlace(dayIdx)}>
                    <Plus className="w-4 h-4" />
                    Add
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {tab === "budget" && (
          <Card className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold flex items-center gap-2">
                <Wallet className="w-5 h-5 text-[var(--color-accent)]" />
                Planned vs. Spent
              </h2>
              <span className="text-sm font-bold">
                ₹{totalSpent.toLocaleString("en-IN")} / ₹
                {Number(record.budget || 0).toLocaleString("en-IN")}
              </span>
            </div>

            <Progress
              value={totalSpent}
              max={Number(record.budget) || 1}
              label="Budget Used"
            />

            <div className="grid sm:grid-cols-3 gap-3">
              <Input
                placeholder="Expense (e.g., Hotel, Lunch)"
                value={expenseTitle}
                onChange={(e) => setExpenseTitle(e.target.value)}
              />
              <Input
                type="number"
                placeholder="Amount (₹)"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value)}
              />
              <Button
                type="button"
                onClick={() => {
                  if (!expenseTitle.trim() || !Number(expenseAmount)) return;
                  setRecord((r) => ({
                    ...r,
                    expenses: [
                      ...(r.expenses || []),
                      {
                        id: `${Date.now()}`,
                        title: expenseTitle.trim(),
                        amount: Number(expenseAmount),
                      },
                    ],
                  }));
                  setExpenseTitle("");
                  setExpenseAmount("");
                }}
              >
                <Plus className="w-4 h-4" />
                Add Expense
              </Button>
            </div>

            <div className="space-y-2">
              {(record.expenses || []).map((ex) => (
                <div
                  key={ex.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-surface-muted)] text-sm"
                >
                  <span>{ex.title}</span>
                  <div className="flex items-center gap-3">
                    <strong>₹{Number(ex.amount).toLocaleString("en-IN")}</strong>
                    <button
                      type="button"
                      onClick={() =>
                        setRecord((r) => ({
                          ...r,
                          expenses: r.expenses.filter((x) => x.id !== ex.id),
                        }))
                      }
                      aria-label={`Delete ${ex.title}`}
                      className="text-[var(--color-danger)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {tab === "checklist" && (
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="space-y-4">
              <h2 className="font-display text-xl font-bold">
                Documents &amp; Travel Checklist
              </h2>
              <div className="space-y-2">
                {(record.checklist || []).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setRecord((r) => ({
                        ...r,
                        checklist: r.checklist.map((c) =>
                          c.id === item.id ? { ...c, done: !c.done } : c
                        ),
                      }))
                    }
                    className="w-full flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-[var(--bg-surface-muted)] text-left text-sm cursor-pointer"
                  >
                    {item.done ? (
                      <CheckSquare className="w-4 h-4 text-[var(--color-success)] shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                    )}
                    <span className={item.done ? "line-through text-[var(--text-muted)]" : ""}>
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Add reminder (e.g., Power adapter)"
                  value={newCheckItem}
                  onChange={(e) => setNewCheckItem(e.target.value)}
                />
                <Button
                  type="button"
                  onClick={() => {
                    if (!newCheckItem.trim()) return;
                    setRecord((r) => ({
                      ...r,
                      checklist: [
                        ...(r.checklist || []),
                        { id: `${Date.now()}`, label: newCheckItem.trim(), done: false },
                      ],
                    }));
                    setNewCheckItem("");
                  }}
                >
                  Add
                </Button>
              </div>
            </Card>

            <Card className="space-y-4">
              <h2 className="font-display text-xl font-bold flex items-center gap-2">
                <FileText className="w-5 h-5 text-[var(--color-primary)]" />
                Trip Notes
              </h2>
              <Textarea
                rows={8}
                placeholder="Write flight numbers, hotel check-in times, or reminders..."
                value={record.notes || ""}
                onChange={(e) => setRecord((r) => ({ ...r, notes: e.target.value }))}
              />
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
