
"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  Activity,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  CirclePlus,
  CloudUpload,
  FileSpreadsheet,
  Loader2,
  LogOut,
  Pencil,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AppFooter } from "@/components/common/footer";

import { CERTIFICATES } from "@/lib/config/certificates";
import {
  adminService,
  clearAdminKey,
  getAdminKey,
  type AdminDashboardData,
  type AdminDelegate,
} from "@/services/admin.service";

type DelegateForm = {
  name: string;
  email: string;
  countryCode: string;
  nationalNumber: string;
};

type CertState = Record<
  string,
  {
    isEligible: boolean;
    paperTitle: string;
  }
>;

const emptyCerts = (): CertState =>
  Object.fromEntries(
    CERTIFICATES.map((certificate) => [
      certificate.key,
      { isEligible: false, paperTitle: "" },
    ])
  );

const STAT_CARDS = [
  { label: "Total delegates", icon: Users },
  { label: "Certificate types", icon: Award },
  { label: "Eligible certificates", icon: FileSpreadsheet },
  { label: "Downloaded certificates", icon: Check },
  { label: "Total downloads", icon: Activity },
];


const getMobilePayload = (
  countryCode: string,
  nationalNumber: string
) => {
  const number = nationalNumber.trim();

  if (!number) return undefined;

  const code = countryCode.trim();

  return {
    countryCode: code.startsWith("+") ? code : `+${code}`,
    nationalNumber: number,
  };
};


export function AdminDashboard() {
  const router = useRouter();

  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);

  const [modal, setModal] = useState<"create" | "edit" | "import" | null>(
    null
  );

  const [selected, setSelected] = useState<AdminDelegate | null>(null);
  const [certs, setCerts] = useState<CertState>(emptyCerts());
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DelegateForm>({
    defaultValues: { countryCode: "+91" },
  });


  const load = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!getAdminKey()) {
        router.replace("/admin/login");
        return;
      }

      const silent = options?.silent ?? false;

      if (silent) {
        setRefreshing(true);
      } else {
        setBusy(true);
      }

      try {
        const result = await adminService.dashboard(page, search);
        setData(result);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to load admin dashboard."
        );

        if (!getAdminKey()) {
          router.replace("/admin/login");
        }
      } finally {
        if (silent) {
          setRefreshing(false);
        } else {
          setBusy(false);
        }
      }
    },
    [page, search, router]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  const openCreate = () => {
    reset({
      name: "",
      email: "",
      countryCode: "+91",
      nationalNumber: "",
    });

    setCerts(emptyCerts());
    setSelected(null);
    setModal("create");
  };

  const openEdit = async (delegate: AdminDelegate) => {
    setSelected(delegate);
    setSaving(true);

    try {
      const detail = await adminService.delegate(delegate.id);
      const state = emptyCerts();

      detail.certificates.forEach((certificate) => {
        state[certificate.key] = {
          isEligible: !!certificate.isEligible,
          paperTitle: certificate.paperTitle ?? "",
        };
      });

      setCerts(state);

      reset({
        name: detail.name,
        email: detail.email,
        countryCode: detail.mobile?.countryCode ?? "+91",
        nationalNumber: detail.mobile?.nationalNumber ?? "",
      });

      setModal("edit");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to open delegate."
      );
    } finally {
      setSaving(false);
    }
  };

  const submit = handleSubmit(async (values) => {
    setSaving(true);

    try {
      const certificatePayload = Object.fromEntries(
        Object.entries(certs)
          .filter(([, value]) => value.isEligible)
          .map(([key, value]) => [
            key,
            {
              isEligible: true,
              ...(value.paperTitle.trim()
                ? { paperTitle: value.paperTitle.trim() }
                : {}),
            },
          ])
      );

      const mobile = getMobilePayload(
        values.countryCode,
        values.nationalNumber
      );

      const payload = {
        name: values.name,
        email: values.email,
        mobile,
        certificates: certificatePayload,
      };

      if (modal === "create") {
        await adminService.createDelegate(payload);
        toast.success("Delegate created.");
      } else if (selected) {
        await adminService.updateDelegate(selected.id, {
          name: values.name,
          email: values.email,
          mobile: mobile ?? null,
          certificates: Object.fromEntries(
            Object.entries(certs).map(([key, value]) => [
              key,
              {
                isEligible: value.isEligible,
                paperTitle: value.paperTitle,
              },
            ])
          ),
        });

        toast.success("Delegate updated.");
      }

      setModal(null);
      await load();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save delegate."
      );
    } finally {
      setSaving(false);
    }
  });

  const remove = async (delegate: AdminDelegate) => {
    if (
      !window.confirm(
        `Permanently delete ${delegate.name}? This also removes their OTP records.`
      )
    ) {
      return;
    }

    try {
      await adminService.deleteDelegate(delegate.id);
      toast.success("Delegate deleted.");
      await load();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Delete failed."
      );
    }
  };

  const importFile = async () => {
    if (!file) {
      toast.error("Choose a CSV file first.");
      return;
    }

    setSaving(true);

    try {
      const result = await adminService.importCsv(file);

      toast.success("CSV import completed.");
      console.info("CSV import summary", result);

      setModal(null);
      setFile(null);

      await load();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "CSV import failed."
      );
    } finally {
      setSaving(false);
    }
  };

  const logout = () => {
    clearAdminKey();
    router.replace("/admin/login");
  };

  const stats = data?.stats.overview;

  const statValues = [
    stats?.totalDelegates,
    stats?.totalCertificateTypes,
    stats?.totalEligibleCertificates,
    stats?.totalDownloadedCertificates,
    stats?.totalDownloads,
  ];

  const formatMobile = (delegate: AdminDelegate) =>
    delegate.mobile?.internationalNumber
      ? `+${delegate.mobile.internationalNumber}`
      : "—";

  const enabledCount = Object.values(certs).filter(
    (certificate) => certificate.isEligible
  ).length;

  return (
    <main className="min-h-screen bg-[#f7f6f2] text-[#142139]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#e8e3d9] bg-white/90 shadow-sm shadow-[#142139]/5 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-5 py-4 lg:px-9">
          <div className="flex items-center gap-3">
            <div className="grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-[#1d304d] to-[#101c30] text-[#e8c77b] shadow-lg shadow-[#17243b]/15">
              <Award className="size-6" />
            </div>

            <div>
              <p className="text-base font-extrabold tracking-wide text-[#142139]">
                AROICON 2026
              </p>
              <p className="mt-0.5 text-[10px] font-bold tracking-[0.24em] text-[#b98a3f]">
                ADMIN CONSOLE
              </p>
            </div>
          </div>


          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="default"
              title="Refresh dashboard"
              aria-label="Refresh dashboard"
              onClick={() => void load({ silent: true })}
              disabled={refreshing || busy}
              className="h-10 gap-2 rounded-xl border-[#e4dfd5] bg-white px-4 text-[#a77b35] shadow-sm transition-all hover:border-[#d8b36b] hover:bg-[#f8f3e8] hover:text-[#17243b]"
            >
              <RefreshCw
                className={`size-4 shrink-0 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>

            <Button
              variant="outline"
              onClick={logout}
              className="h-10 rounded-xl border-[#e4dfd5] px-4 font-semibold text-[#26354b] hover:bg-[#f7f6f2]"
            >
              <LogOut className="mr-2 size-4" />
              Sign out
            </Button>
          </div>

        </div>
      </header>

      <div className="mx-auto max-w-[1600px] px-5 py-8 lg:px-9 lg:py-10">
        {/* Page heading */}
        <section className="flex flex-col justify-between gap-6 xl:flex-row xl:items-end">
          <div>
            <div className="flex items-center gap-2">
              <span className="h-px w-7 bg-[#c49a52]" />
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#a77b35]">
                Administration
              </p>
            </div>

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#142139] sm:text-4xl">
              Certificate operations
            </h1>

            <p className="mt-2 text-base text-slate-500">
              Manage delegates, certificate permissions and download activity.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={() => setModal("import")}
              className="h-11 rounded-xl border-[#ded8cb] bg-white px-5 font-semibold text-[#26354b] shadow-sm hover:bg-[#f9f8f5]"
            >
              <CloudUpload className="mr-2 size-4 text-[#a77b35]" />
              Import CSV
            </Button>

            <Button
              onClick={openCreate}
              className="h-11 rounded-xl bg-[#17243b] px-5 font-semibold text-white shadow-lg shadow-[#17243b]/15 hover:bg-[#263a59]"
            >
              <CirclePlus className="mr-2 size-4 text-[#e8c77b]" />
              Add delegate
            </Button>
          </div>
        </section>

        {/* Statistics */}
        <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {STAT_CARDS.map((card, index) => {
            const Icon = card.icon;

            return (
              <article
                key={card.label}
                className="group rounded-[22px] border border-[#e8e3d9] bg-white p-5 shadow-[0_8px_30px_-20px_rgba(20,33,57,0.2)] transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-500">
                    {card.label}
                  </p>

                  <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#f5f0e5] text-[#a77b35] transition-colors group-hover:bg-[#17243b] group-hover:text-[#e8c77b]">
                    <Icon className="size-5" />
                  </div>
                </div>

                <p className="mt-5 text-3xl font-extrabold tracking-tight text-[#142139] tabular-nums">
                  {busy && stats === undefined ? (
                    <span className="inline-block h-9 w-16 animate-pulse rounded-lg bg-slate-100" />
                  ) : (
                    (statValues[index] ?? 0).toLocaleString()
                  )}
                </p>

                <div className="mt-4 h-[2px] overflow-hidden rounded-full bg-[#eeeae2]">
                  <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-[#d8b36b] to-[#a77b35]" />
                </div>
              </article>
            );
          })}
        </section>

        {/* Certificate analytics */}
        <section className="mt-8 grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          {/* Performance */}
          <div className="rounded-[26px] border border-[#e8e3d9] bg-white p-6 shadow-sm lg:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#142139]">
                  Certificate performance
                </h2>
                <p className="mt-1.5 text-sm text-slate-500">
                  Eligibility and download totals by certificate.
                </p>
              </div>

              <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#f5f0e5] text-[#a77b35]">
                <Award className="size-5" />
              </div>
            </div>

            <div className="mt-7 space-y-5">
              {(data?.stats.certificates ?? []).map((certificate) => {
                const eligible = certificate.eligibleDelegates ?? 0;
                const downloaded = certificate.downloadedDelegates ?? 0;
                const percentage = eligible
                  ? Math.min(100, (downloaded / eligible) * 100)
                  : 0;

                return (
                  <div key={certificate.key}>
                    <div className="flex items-start justify-between gap-3">
                      <p className="max-w-[75%] text-sm font-semibold leading-5 text-[#344258]">
                        {certificate.name}
                      </p>

                      <p className="shrink-0 text-sm font-bold tabular-nums text-[#142139]">
                        {downloaded}
                        <span className="font-medium text-slate-400">
                          {" "}
                          / {eligible}
                        </span>
                      </p>
                    </div>

                    <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-[#eeeae2]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#d8b36b] to-[#a77b35] transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              {!data?.stats.certificates?.length && !busy && (
                <p className="py-8 text-center text-sm text-slate-400">
                  No certificate statistics available.
                </p>
              )}
            </div>
          </div>

          {/* Catalogue */}
          <div className="rounded-[26px] border border-[#e8e3d9] bg-white p-6 shadow-sm lg:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#142139]">
                  Certificate catalogue
                </h2>
                <p className="mt-1.5 text-sm text-slate-500">
                  All downloadable certificate categories.
                </p>
              </div>

              <span className="shrink-0 rounded-full border border-[#eadfc9] bg-[#f8f3e8] px-3.5 py-1.5 text-xs font-bold text-[#9a7134]">
                {CERTIFICATES.length} types
              </span>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {CERTIFICATES.map((certificate, index) => (
                <div
                  key={certificate.key}
                  className="flex min-w-0 items-start gap-3 rounded-2xl border border-[#eeeae2] bg-[#fbfaf8] p-3.5 transition-colors hover:border-[#d8c49b] hover:bg-[#faf7f0]"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-[#e9e2d4] bg-white text-xs font-bold text-[#a77b35]">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-5 text-[#344258]">
                      {certificate.name}
                    </p>

                    {certificate.requiresPaperTitle && (
                      <p className="mt-1 text-xs font-semibold text-[#a77b35]">
                        Requires paper title
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Delegate directory */}
        <section className="mt-8 overflow-hidden rounded-[26px] border border-[#e8e3d9] bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-5 border-b border-[#eeeae2] p-6 lg:flex-row lg:items-center lg:px-7">
            <div>
              <h2 className="text-xl font-bold text-[#142139]">
                Delegate directory
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Search, update certificate access or remove delegate records.
              </p>
            </div>

            <div className="relative w-full lg:max-w-sm">
              <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />

              <Input
                className="h-11 rounded-xl border-[#e5e0d6] bg-[#fbfaf8] pl-10 text-sm shadow-none placeholder:text-slate-400 focus-visible:border-[#c49a52] focus-visible:ring-[#d8b36b]/20"
                placeholder="Search name, email or mobile..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-[#f8f6f1] text-xs uppercase tracking-wider text-[#788397]">
                <tr>
                  <th className="px-7 py-4 font-bold">Delegate</th>
                  <th className="px-6 py-4 font-bold">Mobile</th>
                  <th className="px-6 py-4 font-bold">Certificates</th>
                  <th className="px-6 py-4 font-bold">Downloads</th>
                  <th className="px-6 py-4 font-bold">Registered</th>
                  <th className="px-6 py-4 text-right font-bold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#eeeae2]">
                {(data?.delegates ?? []).map((delegate) => (
                  <tr
                    key={delegate.id}
                    className="transition-colors hover:bg-[#fbfaf8]"
                  >
                    <td className="px-7 py-4">
                      <p className="text-sm font-bold text-[#26354b]">
                        {delegate.name}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {delegate.email}
                      </p>
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {formatMobile(delegate)}
                    </td>

                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full border border-[#eadfc9] bg-[#f8f3e8] px-3 py-1.5 text-xs font-bold text-[#9a7134]">
                        {delegate.eligibleCertificateCount ??
                          delegate.eligibleCertificates?.length ??
                          0}{" "}
                        eligible
                      </span>
                    </td>

                    <td className="px-6 py-4 text-sm font-semibold tabular-nums text-[#344258]">
                      {delegate.totalDownloads ?? 0}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-500">
                      {new Date(delegate.createdAt).toLocaleDateString(
                        "en-IN"
                      )}
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Edit delegate"
                          onClick={() => void openEdit(delegate)}
                          className="rounded-xl text-[#344258] hover:bg-[#f5f0e5] hover:text-[#9a7134]"
                        >
                          <Pencil className="size-4" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          title="Delete delegate"
                          onClick={() => void remove(delegate)}
                          className="rounded-xl text-red-500 hover:bg-red-50"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!busy && (data?.delegates.length ?? 0) === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-16 text-center text-sm text-slate-500"
                    >
                      No delegates found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col gap-4 border-t border-[#eeeae2] bg-[#fbfaf8] px-6 py-4 sm:flex-row sm:items-center sm:justify-between lg:px-7">
            <p className="text-sm text-slate-500">
              Showing{" "}
              <span className="font-bold text-[#344258]">
                {data?.delegates.length ?? 0}
              </span>{" "}
              of{" "}
              <span className="font-bold text-[#344258]">
                {data?.pagination.total ?? 0}
              </span>{" "}
              delegates
              <span className="mx-2 text-slate-300">·</span>
              Page {data?.pagination.page ?? page} of{" "}
              {Math.max(data?.pagination.totalPages ?? 1, 1)}
            </p>

            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={!data?.pagination.hasPreviousPage || busy}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="h-10 rounded-xl border-[#e4dfd5] bg-white px-4 font-semibold"
              >
                <ChevronLeft className="mr-1 size-4" />
                Previous
              </Button>

              <Button
                variant="outline"
                disabled={!data?.pagination.hasNextPage || busy}
                onClick={() => setPage((current) => current + 1)}
                className="h-10 rounded-xl border-[#e4dfd5] bg-white px-4 font-semibold"
              >
                Next
                <ChevronRight className="ml-1 size-4" />
              </Button>
            </div>
          </div>
        </section>

        {/* Reusable footer */}
        <AppFooter className="mt-9" />
      </div>

      {/* Modal */}
      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101c30]/65 p-3 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModal(null);
          }}
        >
          <section className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[26px] border border-[#e8e3d9] bg-white shadow-2xl">
            <div className="h-[3px] bg-gradient-to-r from-transparent via-[#d8b36b] to-transparent" />

            <div className="flex items-center justify-between border-b border-[#eeeae2] px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-[#142139]">
                  {modal === "create"
                    ? "Add delegate"
                    : modal === "edit"
                      ? "Edit delegate"
                      : "Import delegates"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {modal === "import"
                    ? "Upload the organizer CSV with all 12 certificate permission columns."
                    : "Delegate information and certificate eligibility."}
                </p>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setModal(null)}
                className="rounded-xl"
              >
                <X className="size-5" />
              </Button>
            </div>

            {/* Import CSV */}
            {modal === "import" ? (
              <div className="space-y-5 overflow-y-auto p-6">
                <div className="rounded-2xl border-2 border-dashed border-[#dcd5c8] bg-[#fbfaf8] p-8 text-center">
                  <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#eaf4ed] text-emerald-700">
                    <FileSpreadsheet className="size-7" />
                  </div>

                  <p className="mt-4 text-base font-bold text-[#26354b]">
                    Choose delegate CSV
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    CSV only · Maximum 10 MB
                  </p>

                  <Input
                    className="mx-auto mt-5 max-w-sm bg-white"
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(event) =>
                      setFile(event.target.files?.[0] ?? null)
                    }
                  />

                  {file && (
                    <p className="mt-3 text-sm font-semibold text-[#344258]">
                      {file.name} · {(file.size / 1024).toFixed(1)} KB
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                  Required columns: <b>name</b>, <b>email</b>, plus one
                  boolean column for each certificate key:{" "}
                  {CERTIFICATES.map((certificate) => certificate.key).join(
                    ", "
                  )}
                  .
                </div>

                <div className="flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={() => setModal(null)}
                    className="rounded-xl"
                  >
                    Cancel
                  </Button>

                  <Button
                    onClick={() => void importFile()}
                    disabled={saving || !file}
                    className="rounded-xl bg-[#17243b] hover:bg-[#263a59]"
                  >
                    {saving ? (
                      <Loader2 className="mr-2 size-4 animate-spin" />
                    ) : (
                      <CloudUpload className="mr-2 size-4" />
                    )}
                    Import CSV
                  </Button>
                </div>
              </div>
            ) : (
              /* Create / Edit delegate */
              <form
                onSubmit={submit}
                className="overflow-y-auto p-6"
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Full name</Label>
                    <Input
                      {...register("name", {
                        required: "Name is required.",
                        minLength: {
                          value: 2,
                          message: "Enter at least 2 characters.",
                        },
                      })}
                      placeholder="Delegate full name"
                      className="h-11 rounded-xl"
                    />
                    {errors.name && (
                      <p className="text-xs text-red-600">
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Email address</Label>
                    <Input
                      type="email"
                      {...register("email", {
                        required: "Email is required.",
                      })}
                      placeholder="name@example.com"
                      className="h-11 rounded-xl"
                    />
                    {errors.email && (
                      <p className="text-xs text-red-600">
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Country code</Label>
                    <Input
                      {...register("countryCode")}
                      placeholder="+91"
                      className="h-11 rounded-xl"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Mobile number</Label>
                    <Input
                      {...register("nationalNumber")}
                      placeholder="10-digit mobile number"
                      className="h-11 rounded-xl"
                    />
                  </div>
                </div>

                <div className="mt-8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-[#142139]">
                        Certificate permissions
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        Enable each certificate the delegate is allowed to
                        download.
                      </p>
                    </div>

                    <span className="rounded-full border border-[#eadfc9] bg-[#f8f3e8] px-3 py-1.5 text-xs font-bold text-[#9a7134]">
                      {enabledCount}/{CERTIFICATES.length} enabled
                    </span>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {CERTIFICATES.map((certificate) => (
                      <div
                        key={certificate.key}
                        className={`rounded-2xl border p-4 transition-colors ${certs[certificate.key]?.isEligible
                            ? "border-[#d8bd86] bg-[#faf6ed]"
                            : "border-[#e8e3d9] bg-white"
                          }`}
                      >
                        <label className="flex cursor-pointer items-start gap-3">
                          <input
                            type="checkbox"
                            className="mt-1 size-4 accent-[#a77b35]"
                            checked={
                              !!certs[certificate.key]?.isEligible
                            }
                            onChange={(event) =>
                              setCerts((current) => ({
                                ...current,
                                [certificate.key]: {
                                  ...current[certificate.key],
                                  isEligible: event.target.checked,
                                },
                              }))
                            }
                          />

                          <span className="text-sm font-semibold leading-5 text-[#344258]">
                            {certificate.name}
                          </span>
                        </label>

                        {certificate.requiresPaperTitle &&
                          certs[certificate.key]?.isEligible && (
                            <Input
                              className="mt-3 h-10 rounded-xl bg-white text-sm"
                              placeholder={
                                certificate.titlePlaceholder ??
                                "Enter title"
                              }
                              value={
                                certs[certificate.key]?.paperTitle ?? ""
                              }
                              onChange={(event) =>
                                setCerts((current) => ({
                                  ...current,
                                  [certificate.key]: {
                                    ...current[certificate.key],
                                    paperTitle: event.target.value,
                                  },
                                }))
                              }
                            />
                          )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-8 flex justify-end gap-3 border-t border-[#eeeae2] pt-5">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setModal(null)}
                    className="rounded-xl"
                  >
                    Cancel
                  </Button>

                  <Button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-[#17243b] px-5 hover:bg-[#263a59]"
                  >
                    {saving ? (
                      <Loader2 className="mr-2 size-4 animate-spin" />
                    ) : (
                      <Check className="mr-2 size-4" />
                    )}
                    {modal === "create"
                      ? "Create delegate"
                      : "Save changes"}
                  </Button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
