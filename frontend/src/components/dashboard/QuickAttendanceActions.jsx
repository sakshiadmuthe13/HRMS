import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion as Motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, LogIn, LogOut } from "lucide-react";
import { toast } from "react-toastify";
import { toZonedTime } from "date-fns-tz";
import { format } from "date-fns";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000/api";
const TIME_ZONE = "Asia/Kolkata";

const fetchJson = async (path) => {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || response.statusText || "Attendance request failed");
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
};

const postJson = async (path) => {
  const token = localStorage.getItem("token") || sessionStorage.getItem("token");
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    credentials: "include",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      "Content-Type": "application/json",
    },
    body: "{}",
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || response.statusText || "Attendance request failed");
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
};

const getTodayKey = () => format(toZonedTime(new Date(), TIME_ZONE), "yyyy-MM-dd");

const getTimingWarning = (actionType, leaveRecords) => {
  const todayKey = getTodayKey();
  const todayLeave = leaveRecords.find((leave) => {
    const from = String(leave.fromDate || "").slice(0, 10);
    const to = String(leave.toDate || "").slice(0, 10);
    return leave.status === "Approved" && from <= todayKey && to >= todayKey;
  });
  const halfDayType = todayLeave?.halfDay ? todayLeave.halfDayType : null;
  const now = toZonedTime(new Date(), TIME_ZONE);
  const totalMinutes = now.getHours() * 60 + now.getMinutes();

  if (actionType === "checkin") {
    const threshold = halfDayType === "first_half" ? 14 * 60 + 30 : 10 * 60;
    if (totalMinutes > threshold) {
      const minutes = totalMinutes - threshold;
      return { warning: true, message: `You are checking in late by ${minutes} minutes. Salary deduction may apply.` };
    }
  }

  if (actionType === "checkout") {
    const threshold = halfDayType === "second_half" ? 14 * 60 : 18 * 60 + 30;
    if (totalMinutes < threshold) {
      const minutes = threshold - totalMinutes;
      return { warning: true, message: `You are checking out ${minutes} minutes early. Salary deduction may apply.` };
    }
  }

  return { warning: false };
};

const QuickAttendanceActions = ({ role }) => {
  const [attendance, setAttendance] = useState(null);
  const [leaveRecords, setLeaveRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [confirmModal, setConfirmModal] = useState(null);
  const requestInFlight = useRef(false);

  const refreshAttendance = useCallback(async () => {
    const [todayRecord, leaveResponse] = await Promise.all([
      fetchJson(`/${role}/attendance?date=${getTodayKey()}`),
      fetchJson(`/${role}/leave/my`),
    ]);
    setAttendance(todayRecord || null);
    setLeaveRecords(Array.isArray(leaveResponse?.leaves) ? leaveResponse.leaves : []);
  }, [role]);

  useEffect(() => {
    let active = true;
    refreshAttendance().catch((error) => {
      if (active) {
        console.error("Failed to load dashboard attendance:", error);
        setAttendance(null);
      }
    });
    return () => {
      active = false;
    };
  }, [refreshAttendance]);

  const executeAction = async (action) => {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setLoading(true);
    setConfirmModal(null);

    try {
      const response = await postJson(`/${role}/attendance/${action}`);
      const successMessage = action === "checkin"
        ? "Successfully checked in!"
        : action === "checkout"
          ? "Successfully checked out!"
          : action === "break/start"
            ? "Break started! Enjoy your break."
            : "Break ended! Welcome back.";
      toast.success(successMessage);
      await refreshAttendance();

      if (action === "break/end" && response?.total_break_minutes > 60) {
        const exceeded = response.total_break_minutes - 60;
        setConfirmModal({
          title: "Break Time Exceeded",
          message: `Your break time exceeded by ${exceeded} minutes (Total break: ${response.total_break_minutes} mins). This will affect your salary calculation.`,
          confirmLabel: "OK",
          onConfirm: () => setConfirmModal(null),
        });
      }
    } catch (error) {
      toast.error(error.message || "Attendance action failed");
    } finally {
      requestInFlight.current = false;
      setLoading(false);
    }
  };

  const handleCheckAction = (action) => {
    const timing = getTimingWarning(action, leaveRecords);
    if (timing.warning) {
      setConfirmModal({
        title: action === "checkin" ? "Late Check-In Alert" : "Early Check-Out Alert",
        message: timing.message,
        confirmLabel: action === "checkin" ? "Continue Check-In" : "Check Out Anyway",
        onConfirm: () => executeAction(action),
      });
      return;
    }
    executeAction(action);
  };

  const hasCheckedIn = Boolean(attendance?.checkIn);
  const hasCheckedOut = Boolean(attendance?.checkOut);

  const buttonClass = "inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <>
      <div className="flex w-full justify-end">
        {!hasCheckedIn ? (
          <button type="button" disabled={loading} onClick={() => handleCheckAction("checkin")} className={`${buttonClass} w-[150px] bg-primary text-white shadow-sm hover:bg-secondary`}>
            <LogIn size={16} /> Check In
          </button>
        ) : !hasCheckedOut ? (
          <button type="button" disabled={loading} onClick={() => handleCheckAction("checkout")} className={`${buttonClass} w-[150px] bg-primary text-white shadow-sm hover:bg-secondary`}>
            <LogOut size={16} /> Check Out
          </button>
        ) : (
          <div className={`${buttonClass} w-[150px] border border-primary/15 bg-primary/5 text-primary`}>
            <CheckCircle2 size={16} /> Completed
          </div>
        )}
      </div>

      {createPortal(
        <AnimatePresence>
          {confirmModal && (
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
          >
            <Motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <AlertTriangle size={20} />
                </div>
                <h3 className="text-lg font-bold text-gray-900">{confirmModal.title}</h3>
              </div>
              <p className="mb-6 text-sm font-medium leading-relaxed text-secondary">{confirmModal.message}</p>
              <div className="flex gap-3">
                {confirmModal.title !== "Break Time Exceeded" && (
                  <button type="button" onClick={() => setConfirmModal(null)} className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-xs font-semibold text-secondary hover:bg-gray-50">
                    Cancel
                  </button>
                )}
                <button type="button" onClick={confirmModal.onConfirm} className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-secondary">
                  {confirmModal.confirmLabel}
                </button>
              </div>
            </Motion.div>
          </Motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
};

export default QuickAttendanceActions;
