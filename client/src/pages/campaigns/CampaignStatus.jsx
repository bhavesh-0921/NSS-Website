import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ClipboardList } from 'lucide-react';
import useApi from '../../hooks/useApi';
import { campaignApi } from '../../api/endpoints';
import Button from '../../components/ui/Button';
import StatusPill from '../../components/ui/StatusPill';
import Stepper from '../../components/ui/Stepper';
import { LoadingState, ErrorState, EmptyState } from '../../components/ui/States';
import PaymentModal from '../../components/campaign/PaymentModal';
import { fmtDateTime, inr } from '../../lib/format';

function buildSteps(c) {
  const steps = [{ label: 'Contribution registered', meta: fmtDateTime(c.createdAt), state: 'done' }];

  if (c.type === 'monetary') {
    const paid = c.paymentStatus === 'paid';
    steps.push({
      label: paid ? `Payment received (${inr(c.amount)})` : `Payment pending (${inr(c.amount)})`,
      meta: paid ? `Ref: ${c.paymentReference}` : 'Complete the payment to finish this contribution.',
      state: paid ? 'done' : c.paymentStatus === 'failed' ? 'current' : 'current',
    });
    steps.push({
      label: c.verificationStatus === 'verified' ? 'Verified — impact points awarded' : 'Verification',
      meta: c.verifiedAt ? fmtDateTime(c.verifiedAt) : 'Automatic after successful payment',
      state: c.verificationStatus === 'verified' ? 'done' : 'todo',
    });
  } else if (c.type === 'physical') {
    if (c.deliveryMode === 'pickup') {
      steps.push({
        label: c.collectionStatus === 'scheduled' ? 'Pickup scheduled' : 'Pickup to be scheduled',
        meta: c.collectionStatus === 'scheduled' ? `${c.scheduledSlot}${c.collectedBy ? ` · ${c.collectedBy}` : ''}` : 'The team will assign a volunteer and slot.',
        state: c.collectionStatus === 'scheduled' ? 'done' : 'current',
      });
    } else {
      steps.push({
        label: 'Drop-off',
        meta: c.dropOffLocation,
        state: c.collectionStatus === 'received' ? 'done' : 'current',
      });
    }
    steps.push({
      label: c.collectionStatus === 'received' ? 'Items received by NSS' : 'Items received',
      meta: c.collectionStatus === 'received' ? 'Received at the NSS desk' : undefined,
      state: c.collectionStatus === 'received' ? 'done' : 'todo',
    });
    steps.push({
      label: c.verificationStatus === 'verified' ? 'Verified — impact points awarded' : 'Verification',
      meta: c.verifiedAt ? `by NSS · ${fmtDateTime(c.verifiedAt)}` : undefined,
      state: c.verificationStatus === 'verified' ? 'done' : 'todo',
    });
  } else {
    steps.push({
      label: c.verificationStatus === 'verified' ? 'Verified — impact points awarded' : 'Awaiting verification by organiser',
      meta: c.verifiedAt ? fmtDateTime(c.verifiedAt) : c.volunteerRole,
      state: c.verificationStatus === 'verified' ? 'done' : 'current',
    });
  }
  return steps;
}

export default function CampaignStatus() {
  const { slug } = useParams();
  const { data, loading, error, refetch } = useApi(() => campaignApi.detail(slug), [slug]);
  const [resuming, setResuming] = useState(null); // contribution awaiting payment

  if (loading) return <LoadingState label="Loading your contributions…" />;
  if (error) {
    return (
      <div className="container-page py-16">
        <ErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const { campaign, myContributions = [] } = data;

  return (
    <div className="bg-paper py-12">
      <div className="container-page max-w-3xl">
        <Link to={`/campaigns/${slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-mauve transition hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> {campaign.name}
        </Link>
        <h1 className="mt-4 font-display text-3xl font-bold text-ink sm:text-4xl">My contribution status</h1>
        <p className="mt-2 text-sm text-mauve">
          Every contribution you make is tracked here, step by step, until it is verified and recognised.
        </p>

        {myContributions.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No contributions yet"
            text={`You haven't contributed to ${campaign.name} yet.`}
            className="mt-8"
            action={<Button to={`/campaigns/${slug}/register`}>Contribute now</Button>}
          />
        ) : (
          <div className="mt-8 space-y-5">
            {myContributions.map((c) => (
              <article key={c._id} className="card p-6 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg font-bold text-ink">
                      {c.type === 'monetary'
                        ? `${inr(c.amount)} monetary contribution`
                        : c.type === 'volunteer'
                          ? `Volunteering — ${c.volunteerRole}`
                          : `${c.quantity} × ${c.itemType}`}
                    </p>
                    <p className="mt-1 text-xs text-mauve/70">Registered {fmtDateTime(c.createdAt)}</p>
                  </div>
                  <StatusPill status={c.verificationStatus} />
                </div>

                {c.verificationStatus === 'rejected' && (
                  <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
                    This contribution was rejected by NSS. {c.rejectNote && `Reason: ${c.rejectNote}`}
                  </p>
                )}

                {c.type === 'monetary' && c.paymentStatus === 'pending' && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3">
                    <p className="text-sm font-semibold text-amber-700">Payment incomplete — your contribution counts once paid.</p>
                    <Button size="sm" onClick={() => setResuming(c)}>
                      Complete payment
                    </Button>
                  </div>
                )}

                <div className="mt-5">
                  <Stepper steps={buildSteps(c)} />
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {resuming && (
        <PaymentModal
          open
          contributionId={resuming._id}
          payment={{ provider: resuming.paymentProvider, orderId: resuming.paymentOrderId, amount: resuming.amount, keyId: null, pname: '', pemail: '' }}
          onClose={() => {
            setResuming(null);
            refetch();
          }}
          onSuccess={() => {
            setResuming(null);
            refetch();
          }}
        />
      )}
    </div>
  );
}
