import InterviewLists from "@/app/components/interview/InterviewLists";

const AvailableInterviews = () => {
  return (
    <InterviewLists
      heading="Available interviews"
      allowViewInterview={false}
      showStatusFilter={false}
    />
  );
};

export default AvailableInterviews;
