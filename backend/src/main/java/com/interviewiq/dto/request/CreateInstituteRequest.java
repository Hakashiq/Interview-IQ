package com.interviewiq.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateInstituteRequest {

    @NotBlank(message = "Institute name is required")
    @Size(min = 2, max = 200, message = "Institute name must be between 2 and 200 characters")
    private String instituteName;

    private String userEmail;
    private String city;
    private String state;
    private String country;
}
