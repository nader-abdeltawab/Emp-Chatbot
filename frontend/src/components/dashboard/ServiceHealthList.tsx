import React, { Fragment } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { Activity } from 'lucide-react';
import type { ServiceHealth } from '../../types';

interface Props {
  services: ServiceHealth[];
}

const statusColor = (status: string) => {
  if (status.toLowerCase() === 'healthy') return 'bg-emerald-500';
  if (status.toLowerCase() === 'degraded') return 'bg-amber-400';
  return 'bg-rose-500';
};

const ServiceHealthList: React.FC<Props> = ({ services }) => {
  const [selected, setSelected] = React.useState<ServiceHealth | null>(null);

  return (
    <>
      <div className="rounded-2xl border border-border bg-surface p-4 shadow-card">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Activity className="h-4 w-4" />
            Service Health
          </div>
          <span className="text-xs text-slate-500">Auto-refreshes every 30s</span>
        </div>
        <ul className="space-y-2 text-sm">
          {services.map((svc) => (
            <li
              key={svc.service}
              className="flex items-center justify-between rounded-xl border border-border bg-surfaceMuted px-3 py-2 text-slate-200"
            >
              <button
                type="button"
                onClick={() => setSelected(svc)}
                className="flex flex-1 items-center gap-2 text-left hover:text-primary focus:outline-none"
              >
                <span className={`h-2.5 w-2.5 rounded-full ${statusColor(svc.status)}`} />
                <span className="font-medium">{svc.service}</span>
              </button>
              <span className="text-[11px] text-slate-400">
                {new Date(svc.lastCheck).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </li>
          ))}
          {services.length === 0 && (
            <li className="rounded-xl border border-dashed border-border px-3 py-6 text-center text-xs text-slate-500">
              No health data yet.
            </li>
          )}
        </ul>
      </div>

      <Transition.Root show={!!selected} as={Fragment}>
        <Dialog as="div" className="relative z-40" onClose={() => setSelected(null)}>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-200"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-150"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/60" />
          </Transition.Child>
          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4 text-center">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-200"
                enterFrom="opacity-0 translate-y-2 scale-95"
                enterTo="opacity-100 translate-y-0 scale-100"
                leave="ease-in duration-150"
                leaveFrom="opacity-100 translate-y-0 scale-100"
                leaveTo="opacity-0 translate-y-2 scale-95"
              >
                <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl border border-border bg-surface p-5 text-left align-middle shadow-card transition-all">
                  <Dialog.Title className="mb-2 text-sm font-semibold text-slate-100">
                    {selected?.service}
                  </Dialog.Title>
                  <div className="space-y-2 text-xs text-slate-300">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${selected ? statusColor(selected.status) : ''}`} />
                      <span className="capitalize">{selected?.status}</span>
                    </div>
                    <div>
                      <span className="font-medium text-slate-400">Last check: </span>
                      <span>
                        {selected
                          ? new Date(selected.lastCheck).toLocaleString([], {
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })
                          : ''}
                      </span>
                    </div>
                    {selected?.metadata && (
                      <pre className="mt-2 max-h-40 overflow-auto rounded-xl bg-surfaceMuted p-2 text-[11px]">
                        {JSON.stringify(selected.metadata, null, 2)}
                      </pre>
                    )}
                  </div>
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setSelected(null)}
                      className="inline-flex items-center rounded-xl bg-surfaceMuted px-3 py-1.5 text-xs text-slate-200 hover:bg-surface focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      Close
                    </button>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition.Root>
    </>
  );
};

export default ServiceHealthList;

