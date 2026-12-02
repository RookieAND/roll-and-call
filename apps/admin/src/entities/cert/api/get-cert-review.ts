import "server-only";
import { listAdminCertProofs } from "@roll-and-call/database/moderation";
import { compact, keyBy, mapValues } from "es-toolkit";

import { waitedDays } from "@/shared/lib";
import { getCurrentServer, loadAdminData, type PhotoKey } from "@/shared/server";

import { certBlockers } from "../model/cert-blockers";
import type { CertQueueFilter } from "../model/cert-queue-filter";
import { certQueueRows } from "../model/cert-queue-rows";
import { filterCertQueue } from "../model/filter-cert-queue";
import { nextReviewableId } from "../model/next-reviewable-id";
import { signCertPhotoUrls } from "./sign-cert-photos";

// filter는 대기열에서 고른 필터다. [다음 건]은 그 안에서 다음 심사 가능 건이다.
export async function getCertReview({ id, filter }: { id: string; filter: CertQueueFilter }) {
  const db = await loadAdminData([
    "users",
    "rulebooks",
    "certifications",
    "certApplications",
    "sellers",
  ]);
  const application = db.certApplications.find((candidate) => candidate.id === id);
  if (!application) return null;
  const user = db.users.find((candidate) => candidate.id === application.userId)!;
  const queue = certQueueRows({
    records: db,
    applications: db.certApplications.filter(
      (candidate) => candidate.status === "pending" || candidate.id === id,
    ),
  });
  const latestRejectionRow = application.previousRejections.at(-1) ?? null;
  const proofRows = await listAdminCertProofs({
    serverId: (await getCurrentServer()).id,
    applicationIds: compact([id, latestRejectionRow?.id]),
  });
  const proofOf = keyBy(proofRows, (row) => row.id);
  const proof = proofOf[id];
  const photoUrlsRaw = proof?.photoUrls ?? {};
  const purchase = {
    ...application.purchase,
    captureUrl: proof?.purchaseCaptureUrl ?? null,
    receiptUrl: proof?.receiptUrl ?? null,
  };
  const latestRejection = latestRejectionRow && {
    ...latestRejectionRow,
    photoUrls: proofOf[latestRejectionRow.id]?.photoUrls ?? {},
  };
  const signed = await signCertPhotoUrls(
    compact([
      ...Object.values(photoUrlsRaw),
      purchase.captureUrl,
      purchase.receiptUrl,
      ...Object.values(latestRejection?.photoUrls ?? {}),
    ]),
  );
  const signedShots = (urls: Partial<Record<PhotoKey, string>>) =>
    mapValues(urls, (url) => (url ? signed.get(url) : undefined));
  const sign = (url: string | null) => (url ? (signed.get(url) ?? null) : null);
  const pending = application.status === "pending";
  const blockers = pending ? certBlockers(application, db) : null;
  const processed =
    application.status === "approved" || application.status === "rejected"
      ? { status: application.status, at: application.processedAt! }
      : null;
  const photoUrls = signedShots(photoUrlsRaw);
  const groupBooks = application.groupId
    ? db.certApplications
        .filter((candidate) => candidate.groupId === application.groupId)
        .map((candidate) => ({
          applicationId: candidate.id,
          label: candidate.rulebook,
          status: candidate.status,
          current: candidate.id === id,
        }))
    : [];
  const captureUrl = sign(purchase.captureUrl);
  const receiptUrl = sign(purchase.receiptUrl);
  const hasProof = compact([...Object.values(photoUrls), captureUrl, receiptUrl]).length > 0;

  return {
    id: application.id,
    rulebookId: application.rulebookId,
    rulebook: application.rulebook,
    format: application.format,
    // 사진 한 묶음으로 함께 신청한 책들(이 신청 포함). 한 권만 낸 신청이면 비어 있다.
    groupBooks,
    waitingOn: blockers?.waitingOn ?? [],
    duplicate: blockers?.duplicate ?? null,
    quiz: application.quiz ?? null,
    appliedAt: application.appliedAt,
    waitedDays: waitedDays(application.appliedAt),
    memo: application.memo,
    photoUrls,
    replacedShots: application.replacedShots,
    purchase: { ...purchase, captureUrl, receiptUrl },
    sellerRegistered: db.sellers.some((seller) => seller.name === application.purchase.seller),
    previousRejectionCount: application.previousRejections.length,
    latestRejection: latestRejection && {
      ...latestRejection,
      photoUrls: signedShots(latestRejection.photoUrls),
    },
    applicant: {
      id: user.id,
      nickname: user.nickname,
      discordHandle: user.discordHandle,
    },
    nextId: nextReviewableId({ rows: filterCertQueue({ rows: queue, filter }), currentId: id }),
    withdrawnAt: application.status === "withdrawn" ? (application.processedAt ?? null) : null,
    processed,
    // 처리된 신청의 증빙이 보관 기간이 지나 지워진 경우
    proofDeleted: Boolean(processed) && !hasProof,
  };
}

export type CertReview = NonNullable<Awaited<ReturnType<typeof getCertReview>>>;
