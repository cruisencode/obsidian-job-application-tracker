export type DefaultJobStatus =
	| "Wishlist"
	| "Applied"
	| "Screening"
	| "Interviewing"
	| "Offer"
	| "Accepted"
	| "Rejected"
	| "Withdrawn"
	| "Ghosted";

export type JobStatus = DefaultJobStatus | (string & {});

export const FINAL_STATUSES = [
	"Accepted",
	"Rejected",
	"Withdrawn",
	"Ghosted",
] as const;

export const FINAL_STATUS_SET: ReadonlySet<string> = new Set(FINAL_STATUSES);

export function isFinalStatus(status: string): boolean {
	return FINAL_STATUS_SET.has(status);
}

export interface Contact {
	id: string;
	name: string;
	role: string; // e.g. "Recruiter", "Coordinator", "Hiring Manager", "Peer"
	email?: string;
	phone?: string;
	linkedin?: string;
	notes?: string;
}

export type InterviewRoundType =
	| "Recruiter Screen"
	| "Technical Screen"
	| "Hiring Manager"
	| "System Design"
	| "Coding Challenge"
	| "Behavioral"
	| "Onsite / Panel"
	| "Executive / Final"
	| "Other";

export interface InterviewRound {
	id: string;
	roundName: string;
	roundType: InterviewRoundType;
	date?: string; // YYYY-MM-DD
	time?: string; // HH:mm
	interviewers?: string;
	prepNotePath?: string;
	status: "Scheduled" | "Completed" | "Cancelled";
	outcomeNotes?: string;
}

export interface StatusHistoryEntry {
	status: JobStatus;
	date: string; // YYYY-MM-DD
	note?: string;
}

export type WorkplaceType = "Remote" | "Hybrid" | "On-site";

export type EmploymentType = "Full-time" | "Contract" | "Part-time" | "Internship";

export interface JobApplication {
	filePath: string;
	company: string;
	role: string;
	status: JobStatus;
	dateApplied: string; // YYYY-MM-DD
	lastUpdated: string; // YYYY-MM-DD
	location?: string;
	workplaceType?: WorkplaceType;
	employmentType?: EmploymentType;
	contractType?: string;
	salary?: string;
	jobUrl?: string;
	source?: string; // e.g. "LinkedIn", "Referral", "Indeed", "Company Site"
	applicationType?: string;
	followUpDate?: string; // YYYY-MM-DD
	contacts: Contact[];
	interviews: InterviewRound[];
	statusHistory: StatusHistoryEntry[];
	tags: string[];
	notes?: string;
	jobDescription?: string;
	jobDescriptionFile?: string; // Path or name of attached PDF or MD file
}

export interface JobApplicationTrackerSettings {
	trackerFolderPath: string;
	createApplicationFolders: boolean;
	relatedFilesStorage: "shared" | "application-specific";
	interviewNotesFolderPath: string;
	attachmentsFolderPath: string;
	statuses: JobStatus[];
	defaultStatus: JobStatus;
	interviewPrepTemplate: string;
	defaultSourceOptions: string[];
	defaultApplicationTypes: string[];
	defaultContractTypes: string[];
	openViewLocation: "tab" | "right-sidebar" | "left-sidebar";
}

export interface JobApplicationFrontMatter {
	type?: string;
	company?: string;
	role?: string;
	status?: JobStatus;
	dateApplied?: string;
	lastUpdated?: string;
	location?: string;
	workplaceType?: WorkplaceType;
	employmentType?: EmploymentType;
	contractType?: string;
	salary?: string;
	jobUrl?: string;
	source?: string;
	applicationType?: string;
	followUpDate?: string;
	jobDescriptionFile?: string;
	tags?: string[];
	contacts?: Contact[];
	interviews?: InterviewRound[];
	statusHistory?: StatusHistoryEntry[];
	[key: string]: unknown;
}

export type JobSortField =
	| "company"
	| "role"
	| "status"
	| "dateApplied"
	| "location"
	| "salary"
	| "source"
	| "applicationType"
	| "contractType"
	| "lastUpdated"
	| "followUpDate";
