export type UserRole = "user" | "reporter" | "admin";
export type NewsStatus = "Pending" | "Approved" | "Published" | "Rejected";
export type NotificationStatus = "Unread" | "Read";

export interface User {
  userId: number;
  name: string;
  email: string;
  username: string;
  role: UserRole;
  articleCount?: number;
}

export interface Category {
  categoryId: number;
  categoryName: string;
  articleCount: number;
}

export interface NewsArticle {
  newsId: number;
  title: string;
  content: string;
  authorId: number;
  authorName: string;
  authorUsername: string;
  categoryId: number;
  categoryName: string;
  image: string;
  date: string;
  status: NewsStatus;
  commentCount: number;
}

export interface CommentRecord {
  commentId: number;
  userId: number;
  newsId: number;
  comment: string;
  date: string;
  commenterName: string;
  commenterUsername: string;
  commenterRole: UserRole;
  newsTitle?: string;
}

export interface NotificationRecord {
  notificationId: number;
  userId: number | null;
  message: string;
  date: string;
  status: NotificationStatus;
  targetName?: string | null;
  targetUsername?: string | null;
}

export interface ReporterStats {
  total: number;
  pending: number;
  approved: number;
  published: number;
  rejected: number;
}

export interface ReporterDashboardData {
  stats: ReporterStats;
  articles: NewsArticle[];
  categories: Pick<Category, "categoryId" | "categoryName">[];
  notifications: Omit<NotificationRecord, "userId">[];
}

export interface AdminStats {
  totalUsers: number;
  totalArticles: number;
  pendingArticles: number;
  approvedArticles: number;
  publishedArticles: number;
  rejectedArticles: number;
  totalCategories: number;
  totalComments: number;
}

export interface AdminDashboardData {
  stats: AdminStats;
  articles: NewsArticle[];
  users: User[];
  categories: Category[];
  comments: CommentRecord[];
  notifications: NotificationRecord[];
}
