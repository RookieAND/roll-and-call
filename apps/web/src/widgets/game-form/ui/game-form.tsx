"use client";

import {
  APPLICATION_QUESTION_DEFAULT,
  DEFAULT_PLAY_MINUTES,
  ROUND_COUNT_MIN,
} from "@roll-and-call/database/games/model";
import { use, useState } from "react";
import { useForm } from "react-hook-form";

import {
  DEFAULT_WINDOW,
  GAME_KIND,
  GAME_VISIBILITY,
  isScheduleConflictRejection,
  PLAY_TYPE,
  RECRUIT_METHOD,
  ROUND_MODE,
  ROUND_REPEAT,
  ROUND_SCHEDULE_KIND,
  SCHEDULE_MODE,
  type ScheduleConflictRejection,
} from "@/entities/game";
import { ruleSetOf, type MyRulebooks } from "@/entities/rulebook";
import type { GameFormValues } from "@/features/write-game";
import type { ActionResult } from "@/shared/api";
import { nextHourInput, toKstDateTimeInput } from "@/shared/lib";
import { TrialContext } from "@/shared/trial";
import { toast, useAction } from "@/shared/ui";

import type { GameDefaults } from "../model/game-defaults";
import type { GameEditContext, MultiRoundOptions } from "../model/game-form-layout";
import { gameFormResolver } from "../model/game-form-resolver";
import { GAME_FORM_STEPS } from "../model/game-form-steps";
import type { ReopenContext } from "../model/reopen-context";
import { roundRepeatOf } from "../model/round-repeat-of";
import { submitErrorMessage } from "../model/submit-error-message";
import { GameFormWizard } from "./game-form-wizard";
import { ScheduleConflictDialog } from "./schedule-conflict-dialog";

interface GameFormProps {
  serverId: string;
  onSubmit: (values: GameFormValues) => Promise<ActionResult | void>;
  defaultGame?: GameDefaults;
  submitLabel: string;
  successMessage?: string;
  edit?: GameEditContext;
  rulebooks?: MyRulebooks;
  supplementRulebooks?: MyRulebooks;
  initialRulebookId?: string;
  reopen?: ReopenContext;
  adultOnlyEnabled?: boolean;
  multiRound?: MultiRoundOptions;
}

export function GameForm({
  serverId,
  onSubmit,
  defaultGame,
  submitLabel,
  successMessage = "저장되었습니다",
  edit,
  rulebooks,
  supplementRulebooks,
  initialRulebookId,
  reopen,
  adultOnlyEnabled = false,
  multiRound,
}: GameFormProps) {
  const { pending, run } = useAction();
  const [conflict, setConflict] = useState<{
    rejection: ScheduleConflictRejection;
    isMulti: boolean;
  } | null>(null);
  // 체험에서는 일부 단계만 보인다.
  const trialStepIndexes = use(TrialContext)?.wizard?.stepIndexes;
  const steps = trialStepIndexes
    ? trialStepIndexes.map((index) => GAME_FORM_STEPS[index]!)
    : GAME_FORM_STEPS;
  // 주소로 넘어온 책(서플리먼트일 수도 있다)은 그 판본의 룰로 바꿔 채운다.
  const initialSet =
    rulebooks && initialRulebookId
      ? ruleSetOf({ myRulebooks: rulebooks, rulebookId: initialRulebookId })
      : null;

  // 여러 번 진행은 등록(다시 열기 포함)에서만 열고, 열지 않은 쪽에서는 한 번으로 연다.
  const isMultiDefault = !edit && !!multiRound && (defaultGame?.roundCount ?? 1) > 1;
  const isCoordinatedDefault =
    isMultiDefault &&
    !!multiRound?.coordinated &&
    defaultGame?.roundScheduleKind === ROUND_SCHEDULE_KIND.coordinated;
  const defaultScheduleKind = isCoordinatedDefault
    ? ROUND_SCHEDULE_KIND.coordinated
    : ROUND_SCHEDULE_KIND.designated;
  const isDesignatedMulti = isMultiDefault && !isCoordinatedDefault;

  const form = useForm<GameFormValues>({
    resolver: gameFormResolver({ rulebooks, supplementRulebooks, edit }),
    defaultValues: {
      title: defaultGame?.title ?? "",
      kind: defaultGame?.kind ?? GAME_KIND.session,
      visibility: defaultGame?.visibility ?? GAME_VISIBILITY.public,
      playType: defaultGame?.playType ?? PLAY_TYPE.voice,
      rule: defaultGame?.rule ?? initialSet?.label ?? "",
      rulebookId: defaultGame?.rulebookId ?? initialSet?.cores[0]?.id ?? "",
      supplements: defaultGame?.supplements ?? [],
      synopsis: defaultGame?.synopsis ?? "",
      ruleOptions: defaultGame?.ruleOptions ?? {},
      genres: defaultGame?.genres ?? [],
      triggers: defaultGame?.triggers ?? [],
      platforms: defaultGame?.platforms ?? [],
      notice: defaultGame?.notice ?? "",
      aiImage: defaultGame?.aiImage ?? false,
      adultOnly: defaultGame?.adultOnly ?? false,
      playMinutesMin:
        defaultGame?.playMinutesMin ?? defaultGame?.playMinutes ?? DEFAULT_PLAY_MINUTES,
      // 최소와 같으면 최대는 비운 것으로 연다.
      playMinutes:
        defaultGame?.playMinutes && defaultGame.playMinutes !== defaultGame.playMinutesMin
          ? defaultGame.playMinutes
          : null,
      maxPlayers: String(defaultGame?.maxPlayers ?? 4),
      minPlayers: String(defaultGame?.minPlayers ?? ""),
      recruitMethod: defaultGame?.recruitMethod ?? RECRUIT_METHOD.firstCome,
      scheduleMode: isDesignatedMulti
        ? SCHEDULE_MODE.fixed
        : (defaultGame?.scheduleMode ?? SCHEDULE_MODE.coordinate),
      endDate: defaultGame?.endDate ? toKstDateTimeInput(defaultGame.endDate) : nextHourInput(),
      confirmedAt: defaultGame?.confirmedAt ? toKstDateTimeInput(defaultGame.confirmedAt) : "",
      rangeStart: defaultGame?.rangeStart ?? "",
      rangeEnd: defaultGame?.rangeEnd ?? "",
      windowStartHour: String(defaultGame?.windowStartHour ?? DEFAULT_WINDOW.startHour),
      windowEndHour: String(defaultGame?.windowEndHour ?? DEFAULT_WINDOW.endHour),
      thumbnailUrl: defaultGame?.thumbnailUrl ?? "",
      thumbnailSpoiler: defaultGame?.thumbnailSpoiler ?? false,
      images: defaultGame?.images ?? [],
      waitlistEnabled: defaultGame?.waitlistEnabled ?? true,
      applicationNoteEnabled: defaultGame?.applicationNoteEnabled ?? false,
      applicationQuestion: defaultGame?.applicationQuestion ?? APPLICATION_QUESTION_DEFAULT,
      minRulePlays: defaultGame?.minRulePlays ?? null,
      requireRulebookCert: defaultGame?.requireRulebookCert ?? false,
      preConfirmed: [],
      roundMode: isMultiDefault ? ROUND_MODE.multi : ROUND_MODE.once,
      roundCount: isMultiDefault ? defaultGame?.roundCount : ROUND_COUNT_MIN,
      roundScheduleKind: defaultScheduleKind,
      roundRepeat: isMultiDefault ? roundRepeatOf(defaultGame?.repeatRule) : ROUND_REPEAT.weekly,
      firstRoundEndAt: "",
      laterRounds: [],
    },
  });

  function onValid(values: GameFormValues) {
    run(async (): Promise<ActionResult> => (await onSubmit(values)) ?? {}, {
      onSuccess: () => toast.success(successMessage),
      onError: (result) => {
        if (isScheduleConflictRejection(result) && result.gmOverlaps.length > 0) {
          setConflict({ rejection: result, isMulti: values.roundMode === ROUND_MODE.multi });
          return;
        }
        const chosen = rulebooks
          ? ruleSetOf({ myRulebooks: rulebooks, rulebookId: values.rulebookId })
          : null;
        const message = submitErrorMessage({ result, homebrew: Boolean(chosen?.homebrew) });
        if (result.field && result.field in values) {
          form.setError(result.field as keyof GameFormValues, { message });
        }
        form.setError("root", { message });
      },
    });
  }

  return (
    <>
      <GameFormWizard
        serverId={serverId}
        form={form}
        pending={pending}
        submitLabel={submitLabel}
        onValid={onValid}
        steps={steps}
        edit={edit}
        rulebooks={rulebooks}
        supplementRulebooks={supplementRulebooks}
        reopen={reopen}
        adultOnlyEnabled={adultOnlyEnabled}
        multiRound={multiRound}
      />
      <ScheduleConflictDialog
        rejection={conflict?.rejection ?? null}
        isMulti={conflict?.isMulti ?? false}
        onClose={() => setConflict(null)}
      />
    </>
  );
}
