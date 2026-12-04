import React from 'react';
import { Ticket as TicketIcon, CheckCircle, Calendar, MapPin, QrCode, X, Download } from 'lucide-react';
import { Ticket } from '@friends/shared';
import { ModalDialog } from '../common/ModalDialog';

interface TicketModalProps {
  ticket: Ticket | null;
  onClose: () => void;
}

export const TicketModal: React.FC<TicketModalProps> = ({ ticket, onClose }) => {
  return (
    <ModalDialog
      isOpen={Boolean(ticket)}
      onClose={onClose}
      labelledBy="ticket-dialog-title"
      closedBy="any"
      className="max-w-md"
    >
      {ticket && (
        <div className="relative w-full bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden p-6 sm:p-8">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ticket modal"
            className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 press-feedback"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>

          {/* Success Tag */}
          <div className="text-center mb-6">
            <div className="w-12 h-12 mx-auto rounded-xl bg-emerald-950/60 border border-emerald-700/40 flex items-center justify-center mb-2">
              <CheckCircle className="w-6 h-6 text-emerald-400" aria-hidden="true" />
            </div>
            <h1 id="ticket-dialog-title" className="text-xl font-bold text-white">
              Event Pass Confirmed
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">Your official entry voucher is ready.</p>
          </div>

          {/* Ticket Card */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-5 shadow-lg relative overflow-hidden mb-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <div className="flex items-center space-x-2">
                <TicketIcon className="w-4 h-4 text-red-400" aria-hidden="true" />
                <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                  Official Event Ticket
                </span>
              </div>
              <span className="text-[11px] font-mono text-black bg-white px-2 py-0.5 rounded-full font-bold">
                Valid Pass
              </span>
            </div>

            <h2 className="text-base font-bold text-white mb-2">{ticket.eventTitle}</h2>

            <div className="space-y-1.5 text-xs text-zinc-300 mb-4">
              <div className="flex items-center space-x-2">
                <Calendar className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                <span>{new Date(ticket.eventStartTime).toLocaleString()}</span>
              </div>
              <div className="flex items-center space-x-2">
                <MapPin className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                <span>{ticket.eventLocation}</span>
              </div>
            </div>

            <div className="border-t border-dashed border-zinc-800 pt-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] text-zinc-400 block uppercase">Attendee</span>
                <span className="text-xs font-semibold text-white truncate block">{ticket.attendeeName}</span>
              </div>
              <div className="text-right flex-shrink-0">
                <span className="text-[10px] text-zinc-400 block uppercase">Ticket Code</span>
                <span className="text-xs font-mono font-bold text-white tabular-nums">{ticket.ticketCode}</span>
              </div>
            </div>

            {/* QR Code Graphic */}
            <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-center">
              <div className="bg-white p-2.5 rounded-xl shadow-md" aria-label={`QR verification pass for ${ticket.ticketCode}`}>
                <QrCode className="w-24 h-24 text-black" aria-hidden="true" />
              </div>
            </div>
          </div>

          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="w-full min-h-[44px] py-2.5 px-4 bg-white hover:bg-zinc-200 text-black font-bold rounded-xl text-xs shadow-md press-feedback flex items-center justify-center space-x-2"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Save Ticket to Wallet</span>
          </button>
        </div>
      )}
    </ModalDialog>
  );
};
