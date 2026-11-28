package com.interviewiq.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InstituteResponse {
    private Long id;
    private String name;
    private String code;
    private String city;
    private String state;
    private String country;
}
