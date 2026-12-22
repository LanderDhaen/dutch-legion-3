import { ColumnType, Insertable, Selectable } from "kysely"

export interface MemberTable {
  createdAt: ColumnType<Date, never, never>
  updatedAt: ColumnType<Date, never, never>
  isActive: ColumnType<boolean, never, boolean>
  id: string
  username: string
  globalName: string | null
  firstJoinedAt: ColumnType<Date, never, never>
  lastJoinedAt: ColumnType<Date, never, Date>
  lastLeftAt: ColumnType<Date | null, never, Date | null>
  rejoins: ColumnType<number, never, number>
}

export type Member = Selectable<MemberTable>
export type InsertableMember = Insertable<MemberTable>
