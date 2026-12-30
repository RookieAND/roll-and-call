import { ParticipationLoading, ParticipationMobileLoading } from "@/views/participation";

export default function Loading() {
  return (
    <>
      <div data-view="desktop" className="contents max-lg:hidden">
        <ParticipationLoading />
      </div>
      <div data-view="mobile" className="contents lg:hidden">
        <ParticipationMobileLoading />
      </div>
    </>
  );
}
