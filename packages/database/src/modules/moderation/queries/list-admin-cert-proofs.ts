import { and, eq, inArray } from "drizzle-orm";

import { db } from "#db/client";
import { certApplications } from "#db/schema";

// 목록 조회에서 뺀 증빙 사진 주소. 심사 화면이 심사 중인 신청과 이전 반려 건만 읽는다.
export function listAdminCertProofs({
  serverId,
  applicationIds,
}: {
  serverId: string;
  applicationIds: readonly string[];
}) {
  return db
    .select({
      id: certApplications.id,
      photoUrls: certApplications.photoUrls,
      purchaseCaptureUrl: certApplications.purchaseCaptureUrl,
      receiptUrl: certApplications.receiptUrl,
    })
    .from(certApplications)
    .where(
      and(eq(certApplications.serverId, serverId), inArray(certApplications.id, applicationIds)),
    );
}
