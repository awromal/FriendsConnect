import React, { useState } from 'react';
import {
  CreditCard,
  Tag,
  CheckCircle2,
  X,
  Lock,
  Calendar,
  MapPin,
  Sparkles,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { EventItem, PromoValidationResult, Ticket } from '@friends/shared';
import { eventService } from '../../services/eventService';
import { ModalDialog } from '../common/ModalDialog';

interface StripeCheckoutModalProps {
  isOpen: boolean;
  event: EventItem;
  userId: string;
  userName: string;
  userEmail: string;
  onClose: () => void;
  onTicketIssued: (ticket: Ticket) => void;
}

export const StripeCheckoutModal: React.FC<StripeCheckoutModalProps> = ({
  isOpen,
  event,
  userId,
  userName,
  userEmail,
  onClose,
  onTicketIssued,
}) => {
  const [promoCodeInput, setPromoCodeInput] = useState<string>('');
  const [promoResult, setPromoResult] = useState<PromoValidationResult | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [cardNumber, setCardNumber] = useState<string>('4242 •••• •••• 4242');
  const [cardExp, setCardExp] = useState<string>('12/28');
  const [cardCvc, setCardCvc] = useState<string>('892');

  const originalPrice = event.ticketPrice;
  const isFree = originalPrice === 0;

  const handleApplyPromo = () => {
    if (!promoCodeInput.trim()) return;
    setPromoError(null);

    const result = eventService.validatePromoCode(promoCodeInput, originalPrice, event.id);
    if (!result.isValid) {
      setPromoError(result.error || 'Invalid promo code. Check spelling and try again.');
      setPromoResult(null);
    } else {
      setPromoResult(result);
    }
  };

  const finalPayable = promoResult?.isValid ? promoResult.finalAmount : originalPrice;
  const discountGiven = promoResult?.isValid ? promoResult.discountAmount : 0;

  const handleCompletePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);
    setIsProcessing(true);
    try {
      const { ticket } = await eventService.processPaymentAndIssueTicket(
        userId,
        userName,
        userEmail,
        event,
        promoResult || undefined
      );
      setIsProcessing(false);
      onTicketIssued(ticket);
    } catch (err: any) {
      setIsProcessing(false);
      setPaymentError(err?.message ? `Payment failed: ${err.message}` : 'Payment failed. Please verify card details and retry.');
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      labelledBy="checkout-dialog-title"
      closedBy="any"
      className="max-w-lg"
    >
      <div className="relative w-full bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden p-6 sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close checkout dialog"
          className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 press-feedback"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3 mb-6 pr-10">
          <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center flex-shrink-0">
            <CreditCard className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
          <div>
            <h1 id="checkout-dialog-title" className="text-xl font-bold text-white">
              Event Checkout & Ticket
            </h1>
            <p className="text-xs text-zinc-400 flex items-center space-x-1">
              <Lock className="w-3 h-3 text-zinc-400" aria-hidden="true" />
              <span>Encrypted via Stripe Gateway & 256-bit SSL</span>
            </p>
          </div>
        </div>

        {/* Event Snapshot */}
        <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 mb-6 flex space-x-4">
          <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-zinc-900">
            <img
              src={event.bannerUrl}
              alt={event.title}
              width={80}
              height={80}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-bold text-white truncate">{event.title}</h2>
            <div className="flex items-center space-x-1 text-xs text-zinc-400 mt-1">
              <Calendar className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
              <span>{new Date(event.startTime).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center space-x-1 text-xs text-zinc-400 mt-0.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
              <span className="truncate">{event.locationName}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleCompletePayment}>
          {/* Promo Code Input Section */}
          {!isFree && (
            <div className="mb-6">
              <label htmlFor="checkout-promo" className="text-xs font-semibold text-zinc-300 mb-1.5 flex items-center space-x-1.5">
                <Tag className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                <span>Promo or Discount Code</span>
              </label>
              <div className="flex space-x-2">
                <input
                  id="checkout-promo"
                  name="promo"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Try FRIENDS2026 or EARLYBIRD10…"
                  value={promoCodeInput}
                  onChange={e => setPromoCodeInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      handleApplyPromo();
                    }
                  }}
                  className="flex-1 min-h-[44px] px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 text-base sm:text-xs font-mono uppercase focus:border-white transition-colors"
                />
                <button
                  type="button"
                  onClick={handleApplyPromo}
                  className="min-h-[44px] px-4 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-semibold border border-zinc-700 press-feedback"
                >
                  Apply
                </button>
              </div>

              {promoError && (
                <p role="alert" className="text-[11px] text-red-400 mt-1.5 flex items-center space-x-1">
                  <AlertCircle className="w-3 h-3 text-red-400 flex-shrink-0" aria-hidden="true" />
                  <span>{promoError}</span>
                </p>
              )}

              {promoResult?.isValid && (
                <div role="status" aria-live="polite" className="mt-2 p-2.5 rounded-xl bg-zinc-950 border border-emerald-800/50 text-zinc-200 text-xs flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                    <span className="font-semibold">Promo Applied ({promoResult.promo?.code})</span>
                  </div>
                  <span className="font-mono tabular-nums text-emerald-400">-${discountGiven.toFixed(2)}</span>
                </div>
              )}
            </div>
          )}

          {/* Price Breakdown */}
          <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 mb-6 space-y-2 text-xs tabular-nums">
            <div className="flex justify-between text-zinc-400">
              <span>Ticket Price ({event.format.toUpperCase()} entry)</span>
              <span className="font-medium text-white">
                {isFree ? 'Free ($0.00)' : `$${originalPrice.toFixed(2)}`}
              </span>
            </div>
            {discountGiven > 0 && (
              <div className="flex justify-between text-emerald-400">
                <span>Promo Discount Applied</span>
                <span className="font-mono">-${discountGiven.toFixed(2)}</span>
              </div>
            )}
            <div className="pt-2 border-t border-zinc-800 flex justify-between text-sm font-bold text-white">
              <span>Total Payable</span>
              <span className="text-white font-mono text-base">${finalPayable.toFixed(2)}</span>
            </div>
          </div>

          {/* Stripe Card Element Simulation (if not free) */}
          {!isFree && finalPayable > 0 && (
            <fieldset className="mb-6 p-4 rounded-xl bg-zinc-950 border border-zinc-800">
              <legend className="text-xs font-semibold text-zinc-300 px-1">Card Details (Stripe Test)</legend>
              <div className="space-y-2 mt-1">
                <div>
                  <label htmlFor="cc-number" className="sr-only">Card number</label>
                  <input
                    id="cc-number"
                    name="cc-number"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    value={cardNumber}
                    onChange={e => setCardNumber(e.target.value)}
                    placeholder="4242 4242 4242 4242…"
                    className="w-full min-h-[44px] px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-base sm:text-xs text-white focus:border-white font-mono tabular-nums"
                  />
                </div>
                <div className="flex space-x-2">
                  <div className="w-1/2">
                    <label htmlFor="cc-exp" className="sr-only">Expiration date</label>
                    <input
                      id="cc-exp"
                      name="cc-exp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      value={cardExp}
                      onChange={e => setCardExp(e.target.value)}
                      placeholder="MM/YY…"
                      className="w-full min-h-[44px] px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-base sm:text-xs text-white focus:border-white font-mono tabular-nums"
                    />
                  </div>
                  <div className="w-1/2">
                    <label htmlFor="cc-csc" className="sr-only">Security code</label>
                    <input
                      id="cc-csc"
                      name="cc-csc"
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      value={cardCvc}
                      onChange={e => setCardCvc(e.target.value)}
                      placeholder="CVC…"
                      className="w-full min-h-[44px] px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-base sm:text-xs text-white focus:border-white font-mono tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </fieldset>
          )}

          {paymentError && (
            <div role="alert" className="mb-4 p-3 rounded-xl bg-red-950/60 border border-red-800/60 text-red-200 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" aria-hidden="true" />
              <span>{paymentError}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isProcessing}
            className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 disabled:opacity-50 text-white font-bold text-sm shadow-md shadow-red-950/50 flex items-center justify-center space-x-2 press-feedback"
          >
            {isProcessing ? (
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Processing payment…</span>
              </div>
            ) : (
              <div className="flex items-center space-x-2 tabular-nums">
                <span>{isFree || finalPayable === 0 ? 'Confirm Free RSVP' : `Pay $${finalPayable.toFixed(2)} & Get Ticket`}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </div>
            )}
          </button>
        </form>
      </div>
    </ModalDialog>
  );
};
