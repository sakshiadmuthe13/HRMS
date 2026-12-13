import React, { useState, useEffect } from "react";
import AdminSelect from "./AdminSelect";
import axios from "axios";
import { format } from "date-fns";
import { Plus, Edit2, Trash2, X, Users, CheckCircle2, AlertCircle, FileText, Briefcase } from "lucide-react";
import { motion as Motion, AnimatePresence } from "framer-motion";
import { toast } from "react-hot-toast";
import DashboardKpiGrid from "./dashboard/DashboardKpiGrid";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000/api";

export default function VacancyManagementPage({ readOnly = false, hideSubtitle = false }) {
  const [vacancies, setVacancies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingVacancy, setEditingVacancy] = useState(null);
  const [confirmModal, setConfirmModal] = useState({
    show: false,
    title: "",
    message: "",
    confirmText: "Delete",
    confirmColor: "bg-red-600 hover:bg-red-700",
    onConfirm: null,
  });

  const triggerConfirm = (title, message, confirmText, confirmColor, onConfirm) => {
    setConfirmModal({
      show: true,
      title,
      message,
      confirmText,
      confirmColor,
      onConfirm: () => {
        onConfirm();
        setConfirmModal((prev) => ({ ...prev, show: false }));
      }
    });
  };

  // Form state
  const [formData, setFormData] = useState({
    jobRole: "",
    department: "",
    positionTitle: "",
    requiredSkills: "",
    experienceRequired: "",
    employmentType: "Full-Time",
    numberOfEmployeesRequired: 1,
    priorityLevel: "Medium",
    salaryRange: "",
    jobDescription: "",
    lastDateToApply: "",
    status: "Active",
  });

  useEffect(() => {
    fetchVacancies();
  }, []);

  const fetchVacancies = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      const res = await axios.get(`${API_BASE}/vacancies`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setVacancies(res.data);
    } catch (err) {
      console.error("Error fetching vacancies:", err);
      toast.error("Failed to load vacancies");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      if (editingVacancy) {
        const res = await axios.put(`${API_BASE}/vacancies/${editingVacancy._id}`, formData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setVacancies((prev) => prev.map((v) => (v._id === editingVacancy._id ? res.data : v)));
        toast.success("Vacancy updated successfully");
      } else {
        const res = await axios.post(`${API_BASE}/vacancies`, formData, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setVacancies([res.data, ...vacancies]);
        toast.success("Vacancy created successfully");
      }
      closeModal();
    } catch (err) {
      console.error("Error saving vacancy:", err);
      toast.error(err.response?.data?.message || "Failed to save vacancy");
    }
  };

  const handleDelete = async (id) => {
    triggerConfirm(
      "Delete Vacancy",
      "Are you sure you want to delete this vacancy? This action cannot be undone.",
      "Delete",
      "bg-red-600 hover:bg-red-700",
      async () => {
        try {
          const token = localStorage.getItem("token") || sessionStorage.getItem("token");
          await axios.delete(`${API_BASE}/vacancies/${id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setVacancies((prev) => prev.filter((v) => v._id !== id));
          toast.success("Vacancy deleted");
        } catch (err) {
          console.error("Error deleting vacancy:", err);
          toast.error("Failed to delete vacancy");
        }
      }
    );
  };

  const handleStatusToggle = async (vacancy) => {
    try {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      const newStatus = vacancy.status === "Active" ? "Inactive" : "Active";
      const res = await axios.put(`${API_BASE}/vacancies/${vacancy._id}`, { status: newStatus }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setVacancies((prev) => prev.map((v) => (v._id === vacancy._id ? res.data : v)));
      toast.success(`Vacancy marked as ${newStatus}`);
    } catch {
      toast.error("Failed to update status");
    }
  };

  const openEditModal = (vacancy) => {
    setEditingVacancy(vacancy);
    setFormData({
      jobRole: vacancy.jobRole,
      department: vacancy.department,
      positionTitle: vacancy.positionTitle,
      requiredSkills: vacancy.requiredSkills,
      experienceRequired: vacancy.experienceRequired,
      employmentType: vacancy.employmentType,
      numberOfEmployeesRequired: vacancy.numberOfEmployeesRequired,
      priorityLevel: vacancy.priorityLevel,
      salaryRange: vacancy.salaryRange,
      jobDescription: vacancy.jobDescription,
      lastDateToApply: vacancy.lastDateToApply ? new Date(vacancy.lastDateToApply).toISOString().split('T')[0] : "",
      status: vacancy.status,
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingVacancy(null);
    setFormData({
      jobRole: "",
      department: "",
      positionTitle: "",
      requiredSkills: "",
      experienceRequired: "",
      employmentType: "Full-Time",
      numberOfEmployeesRequired: 1,
      priorityLevel: "Medium",
      salaryRange: "",
      jobDescription: "",
      lastDateToApply: "",
      status: "Active",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Briefcase size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-black tracking-tight text-primary sm:text-3xl">Vacancy Management</h2>
            {!hideSubtitle && <p className="mt-1 text-sm font-medium text-secondary">Create and manage hiring requirements</p>}
          </div>
        </div>
        {!readOnly && (
          <button
            onClick={() => setShowModal(true)}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-secondary"
          >
            <Plus size={20} /> Publish Vacancy
          </button>
        )}
      </div>

      <DashboardKpiGrid
        columnsClassName="grid-cols-1 gap-4 sm:grid-cols-3 max-w-3xl"
        showActions={false}
        cards={[
          { label: "Total Vacancies", val: vacancies.length, icon: <Briefcase size={18} /> },
          { label: "Active Vacancies", val: vacancies.filter(v => v.status === 'Active').length, icon: <CheckCircle2 size={18} /> },
          {
            label: "Positions Open",
            val: vacancies.reduce((acc, curr) => acc + (curr.numberOfEmployeesRequired - curr.hiredEmployeesCount), 0),
            icon: <Users size={18} />,
          },
        ]}
      />

      {/* Vacancy List */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {loading ? (
          <div className="col-span-full rounded-2xl border border-gray-200 bg-white p-12 text-center text-sm font-medium text-secondary shadow-sm">Loading vacancies...</div>
        ) : vacancies.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-gray-200 bg-white p-12 text-center text-sm font-medium text-secondary shadow-sm">
            No vacancies found.{!readOnly && " Create a new hiring requirement to get started."}
          </div>
        ) : (
          vacancies.map((v) => (
            <div key={v._id} className={`rounded-2xl border bg-white p-5 shadow-sm transition hover:border-primary/20 ${v.status === 'Closed' ? 'opacity-70 border-gray-200' : 'border-gray-200'}`}>
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-lg font-black text-primary">{v.positionTitle}</h3>
                  <div className="mt-1 truncate text-xs font-medium text-secondary">{v.department} • {v.jobRole}</div>
                </div>
                <span className={`shrink-0 rounded-full border px-3 py-1 text-[10px] font-bold ${
                  v.status === 'Active' ? 'border-primary/20 bg-primary/10 text-primary' :
                  v.status === 'Inactive' ? 'border-amber-200 bg-amber-50 text-amber-700' :
                  'border-gray-200 bg-gray-50 text-gray-600'
                }`}>
                  {v.status}
                </span>
              </div>
              
              <div className="mb-5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-medium text-secondary">
                  <Users size={15} className="text-primary" />
                  <span>Required: {v.numberOfEmployeesRequired}</span>
                  <span className="text-gray-300">|</span>
                  <span className="font-semibold text-primary">Hired: {v.hiredEmployeesCount}</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-secondary">
                  <AlertCircle size={15} className="text-primary" /> Priority: <span className="font-semibold text-primary">{v.priorityLevel}</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-secondary">
                  <FileText size={15} className="text-primary" /> Last Date: <span className="font-semibold text-primary">{format(new Date(v.lastDateToApply), 'dd MMM, yyyy')}</span>
                </div>
              </div>

              {!readOnly && (
                <div className="flex items-center justify-between border-t border-gray-100 pt-4">
                  <div className="flex gap-2">
                    <button onClick={() => handleStatusToggle(v)} className="text-xs font-semibold text-secondary transition hover:text-primary" disabled={v.status === 'Closed'}>
                      {v.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>
                    {v.status !== 'Closed' && (
                      <button onClick={() => {
                          triggerConfirm(
                            "Close Vacancy",
                            "Are you sure you want to close this vacancy? This will mark it as closed.",
                            "Close Vacancy",
                            "bg-red-600 hover:bg-red-700",
                            () => {
                              const token = localStorage.getItem("token") || sessionStorage.getItem("token");
                              axios.put(`${API_BASE}/vacancies/${v._id}`, { status: 'Closed' }, { headers: { Authorization: `Bearer ${token}` } })
                                .then(res => setVacancies(prev => prev.map(vac => vac._id === v._id ? res.data : vac)))
                                .catch(() => toast.error('Failed to close vacancy'));
                            }
                          );
                        }} className="text-xs font-semibold text-red-500 transition hover:text-red-700">
                        Close
                      </button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => openEditModal(v)} className="rounded-lg bg-primary/10 p-2 text-primary transition hover:bg-primary hover:text-white" title="Edit">
                      <Edit2 size={16} />
                    </button>
                    <button onClick={() => handleDelete(v._id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition" title="Delete">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* --- VACANCY MODAL --- */}
      <AnimatePresence>
        {!readOnly && showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <Motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl"
            >
              <div className="px-8 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                <h3 className="text-2xl font-black text-primary tracking-tight">
                  {editingVacancy ? "Edit Vacancy" : "Create Hiring Requirement"}
                </h3>
                <button onClick={closeModal} className="text-gray-500 hover:text-red-500 transition">
                  <X size={24} />
                </button>
              </div>
              <div className="p-8 overflow-y-auto flex-1">
                <form id="vacancyForm" onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Job Role</label>
                      <input type="text" name="jobRole" required value={formData.jobRole} onChange={handleInputChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition" placeholder="e.g. Developer" />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Position Title</label>
                      <input type="text" name="positionTitle" required value={formData.positionTitle} onChange={handleInputChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition" placeholder="e.g. Senior Frontend Engineer" />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Department</label>
                      <input type="text" name="department" required value={formData.department} onChange={handleInputChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition" placeholder="e.g. Engineering" />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Required Skills</label>
                      <input type="text" name="requiredSkills" required value={formData.requiredSkills} onChange={handleInputChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition" placeholder="e.g. React, Node.js" />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Experience Required</label>
                      <input type="text" name="experienceRequired" required value={formData.experienceRequired} onChange={handleInputChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition" placeholder="e.g. 2-4 Years" />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Salary Range</label>
                      <input type="text" name="salaryRange" value={formData.salaryRange} onChange={handleInputChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition" placeholder="e.g. 5LPA - 8LPA" />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Employment Type</label>
                      <AdminSelect name="employmentType" required value={formData.employmentType} onChange={handleInputChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition">
                        <option value="Full-Time">Full-Time</option>
                        <option value="Part-Time">Part-Time</option>
                        <option value="Contract">Contract</option>
                        <option value="Internship">Internship</option>
                      </AdminSelect>
                    </div>
                    <div>
                      <label className="block text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Priority Level</label>
                      <AdminSelect name="priorityLevel" required value={formData.priorityLevel} onChange={handleInputChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition">
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Urgent">Urgent</option>
                      </AdminSelect>
                    </div>
                    <div>
                      <label className="block text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Employees Required</label>
                      <input type="number" min="1" name="numberOfEmployeesRequired" required value={formData.numberOfEmployeesRequired} onChange={handleInputChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition" />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Last Date To Apply</label>
                      <input type="date" name="lastDateToApply" required value={formData.lastDateToApply} onChange={handleInputChange} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Job Description</label>
                    <textarea name="jobDescription" required value={formData.jobDescription} onChange={handleInputChange} rows="4" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition" placeholder="Detailed job description..."></textarea>
                  </div>
                </form>
              </div>
              <div className="px-8 py-5 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-4">
                <button type="button" onClick={closeModal} className="px-6 py-3 font-bold text-gray-600 hover:text-gray-900 transition">Cancel</button>
                <button type="submit" form="vacancyForm" className="px-8 py-3 bg-primary text-white font-bold rounded-xl hover:bg-secondary transition shadow-md hover:shadow-lg">
                  {editingVacancy ? "Update Vacancy" : "Publish Vacancy"}
                </button>
              </div>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- CONFIRMATION MODAL --- */}
      <AnimatePresence>
        {!readOnly && confirmModal.show && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <Motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden flex flex-col border border-gray-100 p-6 text-center"
            >
              <div className="flex justify-center mb-4">
                <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center border border-red-100 text-red-500">
                  <AlertCircle size={32} />
                </div>
              </div>
              
              <h3 className="text-2xl font-black text-primary tracking-tight mb-2">
                {confirmModal.title}
              </h3>
              <p className="text-gray-500 font-semibold mb-6">
                {confirmModal.message}
              </p>

              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setConfirmModal((prev) => ({ ...prev, show: false }))}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmModal.onConfirm}
                  className={`flex-1 py-3 text-white font-bold rounded-xl transition shadow-md hover:shadow-lg ${confirmModal.confirmColor}`}
                >
                  {confirmModal.confirmText}
                </button>
              </div>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
