export interface ProductItem {
  title: string
  description: string
  category: string
  price: number
  imageUrl: string
  imagePublicId: string
  owner: Owner
  status: string
  rejectionReason: string
  reviewedBy: string
  reviewedAt: string
  createdAt: string
  updatedAt: string
  id: string
}

export interface Owner {
  name: string
  email: string
  id: string
}





export interface ApiResponce<T> {
  success: boolean
  data: T
  meta: Meta
}

export interface Meta {
  page: number
  limit: number
  total: number
  pages: number
}