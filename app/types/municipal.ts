export interface MunicipalTerm {
  id: number
  label: string
  authorities_count?: number
}

export interface MunicipalAuthority {
  id: number
  full_name: string
  position_title: string | null
  role: 'mayor' | 'council_member'
  is_current: boolean
  has_photo: boolean
}

export interface MunicipalPoa {
  id: number
  fiscal_year: number
  title: string
  published_documents_count?: number
}

export interface MunicipalPoaVersion {
  id: number
  version_number: number
  document_type: 'initial' | 'reformulated'
  published_at: string | null
  is_current: boolean
}

export interface MunicipalPoaDocument {
  id: number
  title: string
  original_filename: string | null
  published_at: string | null
}
