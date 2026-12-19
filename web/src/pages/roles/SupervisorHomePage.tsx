import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import {
  localizeContentText,
  localizeMachineName,
  useLanguage,
} from '@/lib/i18n-helpers'
import { caseKeys, dashboardKeys } from '@/data/query-keys'
import { CaseStatusPill, CaseTypePill, OverduePill, RiskPill } from '@/components/safety/StatusPill'
import { QueryErrorBanner } from '@/components/safety/QueryErrorBanner'
import { SectionLoading } from '@/components/ui/waveform-loader'
import type { DashboardData, SafetyCase } from '@/types/safetylog'

export function SupervisorHomePage() {
  const { lang, pick } = useLanguage()
  const newCasesQuery = useQuery({
    queryKey: caseKeys.list({ scope: 'supervisor-new', status: 'new', per_page: 6 }),
    queryFn: () =>
      apiFetch<{ data: SafetyCase[]; meta?: { total: number } }>('/cases?status=new&per_page=6'),
  })

  const activeCasesQuery = useQuery({
    queryKey: caseKeys.list({ scope: 'supervisor-active', status: 'in_progress', per_page: 6 }),
    queryFn: () => apiFetch<{ data: SafetyCase[] }>('/cases?status=in_progress&per_page=6'),
  })

  const dashboardQuery = useQuery({
    queryKey: dashboardKeys.summary(),
    queryFn: () => apiFetch<{ data: DashboardData }>('/dashboard'),
  })

  const newCases = newCasesQuery.data?.data ?? []
  const activeCases = activeCasesQuery.data?.data ?? []
  const summary = dashboardQuery.data?.data.summary
  const overdueActions = dashboardQuery.data?.data.overdue_actions ?? []
  const newCasesTotal = newCasesQuery.data?.meta?.total ?? newCases.length
  const hasError = newCasesQuery.isError || activeCasesQuery.isError || dashboardQuery.isError

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[var(--text)]">
            {pick('Ruang Kerja Supervisor', 'Supervisor Workspace')}
          </h1>
          <p className="mt-1 text-[14px] text-[var(--muted)]">
            {pick(
              'Nilai risiko 5×5 untuk laporan baru, tunjuk PIC, dan pantau pelaksanaan tindakan.',
              'Assess 5×5 risk for new reports, assign PICs, and track CAPA execution.',
            )}
          </p>
        </div>
        <Link
          to="/cases?status=new"
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-[6px] bg-[var(--primary)] px-4 text-[14px] font-semibold text-[var(--primary-ink)] hover:bg-[var(--primary-hover)] transition-colors"
        >
          {pick('Buka Antrean Triase', 'Open Triage Queue')}
        </Link>
      </div>

      {hasError && (
        <QueryErrorBanner
          message={pick(
            'Sebagian data Supervisor gagal dimuat.',
            'Failed to load some Supervisor data.',
          )}
          onRetry={() => {
            void newCasesQuery.refetch()
            void activeCasesQuery.refetch()
            void dashboardQuery.refetch()
          }}
        />
      )}

      {/* Panel fokus: antrean triase adalah keputusan utama supervisor */}
      {!newCasesQuery.isLoading && newCasesTotal > 0 && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[8px] border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-5 py-4">
          <span className="text-[36px] leading-none font-semibold tabular-nums text-[var(--accent)]">
            {newCasesTotal}
          </span>
          <div className="min-w-[220px] flex-1">
            <p className="text-[15px] font-semibold text-[var(--text)]">
              {pick('Laporan baru menunggu penilaian risiko', 'New reports awaiting risk assessment')}
            </p>
            <p className="mt-0.5 text-[13px] leading-snug text-[var(--muted)]">
              {pick(
                'Nilai risiko 5×5 dan tunjuk PIC untuk tiap laporan pada antrean di bawah.',
                'Assess 5×5 risk and assign a PIC for each report in the queue below.',
              )}
            </p>
          </div>
        </div>
      )}

      {/* Baris statistik tipografi, tanpa kotak KPI */}
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1.5 border-y border-[var(--rule)] py-3 text-[13.5px] text-[var(--muted)]">
        {!newCasesQuery.isLoading && newCasesTotal === 0 && (
          <span>
            <strong className="text-[16px] font-semibold text-[var(--text)] tabular-nums">0</strong>{' '}
            {pick('laporan menunggu triase', 'reports awaiting triage')}
          </span>
        )}
        <span>
          <strong className="text-[16px] font-semibold text-[var(--text)] tabular-nums">
            {summary ? summary.open_cases_count : '…'}
          </strong>{' '}
          {pick('kasus terbuka', 'open cases')}
        </span>
        <span>
          <strong
            className={`text-[16px] font-semibold tabular-nums ${(summary?.high_risk_open_count ?? 0) > 0 ? 'text-[var(--safety-danger-foreground)]' : 'text-[var(--text)]'}`}
          >
            {summary ? summary.high_risk_open_count : '…'}
          </strong>{' '}
          {pick('risiko tinggi terbuka', 'open high-risk')}
        </span>
        <span>
          <strong
            className={`text-[16px] font-semibold tabular-nums ${(summary?.overdue_actions_count ?? 0) > 0 ? 'text-[var(--safety-danger-foreground)]' : 'text-[var(--text)]'}`}
          >
            {summary ? summary.overdue_actions_count : '…'}
          </strong>{' '}
          {pick('tindakan terlambat', 'overdue actions')}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-start">
        {/* Queue: Baru */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-[18px] font-semibold tracking-tight text-[var(--text)] truncate">
                {pick('Antrean Triase', 'Triage Queue')}
              </h2>
              {newCasesTotal > 0 && (
                <span className="shrink-0 font-mono text-[12px] font-medium text-[var(--muted)] tabular-nums">
                  ({newCasesTotal})
                </span>
              )}
            </div>
            <Link
              to="/cases?status=new"
              className="shrink-0 inline-flex min-h-[44px] items-center gap-1 px-1 text-[13px] font-medium text-[var(--accent)] hover:underline"
            >
              <span>{pick('Semua', 'All')}</span>
            </Link>
          </div>
          <div className="overflow-hidden rounded-[8px] bg-[var(--surface)] border border-[var(--border)] divide-y divide-[var(--rule)]">
            {newCasesQuery.isLoading ? (
              <SectionLoading label={pick('Memuat antrean triase...', 'Loading triage queue...')} className="py-8" />
            ) : newCases.length === 0 ? (
              <div className="p-5 text-[14px] text-[var(--muted)]">
                {pick('Seluruh laporan baru sudah ditriase.', 'All new reports have been triaged.')}
              </div>
            ) : (
              newCases.map((c) => {
                const isCritical = c.is_machine_stopped || c.has_affected_people
                return (
                  <Link
                    key={c.id}
                    to={`/cases/${c.id}`}
                    className={`flex flex-col gap-2 px-4 py-4 sm:px-5 transition-colors ${
                      isCritical
                        ? 'bg-[var(--safety-danger-bg)]/20 hover:bg-[var(--safety-danger-bg)]/40'
                        : 'hover:bg-[var(--hover-row)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <CaseTypePill caseType={c.case_type} />
                        <span className="font-mono text-[12.5px] font-medium text-[var(--muted)] tabular-nums">
                          {c.case_number}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[12px] text-[var(--faint)] tabular-nums">
                        {formatDateTime(c.reported_at)}
                      </span>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="text-[16px] font-semibold leading-snug text-[var(--text)]">
                        {c.machine?.name ? localizeMachineName(lang, c.machine.name, c.machine.code) : pick('Mesin / Area', 'Machine / Area')}
                        {c.machine?.code ? (
                          <span className="ml-1.5 font-mono text-[12.5px] font-normal text-[var(--faint)]">
                            {c.machine.code}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[13.5px] leading-relaxed text-[var(--muted)] line-clamp-2">
                        {localizeContentText(lang, c.description)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-[var(--muted)]">
                        {c.reporter?.name && (
                          <span>
                            {pick('Pelapor:', 'Reporter:')}{' '}
                            <strong className="font-medium text-[var(--text)]">
                              {c.reporter.name}
                            </strong>
                          </span>
                        )}
                        {c.is_machine_stopped && (
                          <span className="font-semibold text-[var(--safety-danger-foreground)]">
                            · {pick('Mesin Berhenti', 'Machine Stopped')}
                          </span>
                        )}
                        {c.has_affected_people && (
                          <span className="font-semibold text-[var(--safety-danger-foreground)]">
                            · {pick('Ada Korban', 'Affected People')}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 text-[13px] font-semibold text-[var(--accent)]">
                        {pick('Nilai Risiko', 'Assess Risk')}
                      </span>
                    </div>
                  </Link>
                )
              })
            )}
          </div>
        </section>

        {/* Active Cases */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-[18px] font-semibold tracking-tight text-[var(--text)] truncate">
                {pick('Tindakan Sedang Berjalan', 'Active Actions')}
              </h2>
              {activeCases.length > 0 && (
                <span className="shrink-0 font-mono text-[12px] font-medium text-[var(--muted)] tabular-nums">
                  ({activeCases.length})
                </span>
              )}
            </div>
            <Link
              to="/cases?status=in_progress"
              className="shrink-0 inline-flex min-h-[44px] items-center gap-1 px-1 text-[13px] font-medium text-[var(--accent)] hover:underline"
            >
              <span>{pick('Semua', 'All')}</span>
            </Link>
          </div>
          <div className="overflow-hidden rounded-[8px] bg-[var(--surface)] border border-[var(--border)] divide-y divide-[var(--rule)]">
            {activeCasesQuery.isLoading ? (
              <SectionLoading label={pick('Memuat kasus aktif...', 'Loading active cases...')} className="py-8" />
            ) : activeCases.length === 0 ? (
              <div className="p-5 text-[14px] text-[var(--muted)]">
                {pick('Belum ada kasus dengan tindakan berjalan.', 'No cases with active actions yet.')}
              </div>
            ) : (
              activeCases.map((c) => {
                const isCritical = c.risk_assessment.risk_level === 'high' || c.is_machine_stopped
                return (
                  <Link
                    key={c.id}
                    to={`/cases/${c.id}`}
                    className={`flex flex-col gap-2 px-4 py-4 sm:px-5 transition-colors ${
                      isCritical
                        ? 'bg-[var(--safety-danger-bg)]/20 hover:bg-[var(--safety-danger-bg)]/40'
                        : 'hover:bg-[var(--hover-row)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-[var(--faint)] min-w-0">
                        <span className="font-mono font-medium text-[var(--muted)] tabular-nums">
                          {c.case_number}
                        </span>
                        {c.machine?.code && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{c.machine.code}</span>
                          </>
                        )}
                      </div>
                      <span className="shrink-0 font-mono text-[12px] text-[var(--faint)] tabular-nums">
                        {formatDateTime(c.reported_at)}
                      </span>
                    </div>

                    <div className="text-[16px] font-semibold leading-snug text-[var(--text)] line-clamp-1">
                      {c.machine?.name || 'Mesin / Area'}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <RiskPill
                          level={c.risk_assessment.risk_level}
                          score={c.risk_assessment.risk_score}
                          label={c.risk_assessment.risk_level_label}
                        />
                        <CaseStatusPill status={c.status} label={c.status_label} />
                        <span className="text-[12px] text-[var(--muted)]">
                          · PIC: <strong className="font-medium text-[var(--text)]">{c.risk_assessment.assigned_pic?.name || '—'}</strong>
                        </span>
                      </div>
                    </div>
                  </Link>
                )
              })
            )}
          </div>
        </section>
      </div>

      {/* Overdue actions: satu markup responsif, tanpa tabel desktop terpisah */}
      {overdueActions.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-[18px] font-semibold tracking-tight text-[var(--text)] leading-snug">
                {pick('Tindakan Melewati Tenggat SLA', 'SLA Overdue Actions')}
              </h2>
              <span className="shrink-0 font-mono text-[12px] font-medium text-[var(--safety-danger-foreground)] tabular-nums">
                ({overdueActions.length})
              </span>
            </div>
            <Link
              to="/dashboard"
              className="shrink-0 inline-flex min-h-[44px] items-center gap-1 px-1 text-[13px] font-medium text-[var(--accent)] hover:underline"
            >
              <span>{pick('Lihat Dashboard', 'View Dashboard')}</span>
            </Link>
          </div>

          <div className="overflow-hidden rounded-[8px] bg-[var(--surface)] border border-[var(--border)] divide-y divide-[var(--rule)]">
            {overdueActions.slice(0, 4).map((oa) => (
              <Link
                key={oa.id}
                to={oa.safety_case ? `/cases/${oa.safety_case.id}` : '/cases'}
                className="flex flex-col gap-1.5 bg-[var(--safety-danger-bg)]/15 px-4 py-4 sm:px-5 transition-colors hover:bg-[var(--safety-danger-bg)]/35"
              >
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <span className="font-mono text-[12px] font-semibold text-[var(--muted)] tabular-nums">
                    {oa.safety_case?.case_number || '…'}
                  </span>
                  <OverduePill label={oa.overdue_label} />
                </div>
                <div className="text-[16px] font-semibold leading-snug text-[var(--text)] line-clamp-2">
                  {oa.title}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[12px] text-[var(--muted)]">
                  <span>
                    PIC: <strong className="font-medium text-[var(--text)]">{oa.pic?.name || '…'}</strong>
                  </span>
                  <span className="tabular-nums font-medium text-[var(--safety-danger-foreground)]">
                    {formatDateTime(oa.due_at)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
